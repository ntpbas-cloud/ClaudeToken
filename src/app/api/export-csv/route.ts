import { NextResponse, type NextRequest } from 'next/server'
import { parsePeriod } from '~/lib/period'
import {
  getProjectsList,
  getSessionsList,
  getModelStats,
  getDailyUsage,
} from '~/lib/queries'
import { toCsv } from '~/lib/csv'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const type = url.searchParams.get('type') ?? 'projects'
  const { period } = parsePeriod(url.searchParams.get('period') ?? undefined)

  let csv = ''
  let filename = `claude-${type}-${new Date().toISOString().slice(0, 10)}.csv`

  switch (type) {
    case 'projects': {
      const rows = getProjectsList(period).map((r) => ({
        project: r.displayName,
        cwd: r.cwd ?? '',
        sessions: r.sessionCount,
        messages: r.messageCount,
        inputTokens: r.totalInputTokens,
        outputTokens: r.totalOutputTokens,
        cacheReadTokens: r.totalCacheReadTokens,
        cacheCreationTokens: r.totalCacheCreationTokens,
        cost: r.totalCost.toFixed(4),
        lastActiveAt: r.lastActiveAt ?? '',
      }))
      csv = toCsv(rows, [
        { key: 'project', label: 'Project' },
        { key: 'cwd', label: 'CWD' },
        { key: 'sessions', label: 'Sessions' },
        { key: 'messages', label: 'Messages' },
        { key: 'inputTokens', label: 'Input Tokens' },
        { key: 'outputTokens', label: 'Output Tokens' },
        { key: 'cacheReadTokens', label: 'Cache Read Tokens' },
        { key: 'cacheCreationTokens', label: 'Cache Creation Tokens' },
        { key: 'cost', label: 'Cost (USD)' },
        { key: 'lastActiveAt', label: 'Last Active' },
      ])
      break
    }
    case 'sessions': {
      const rows = getSessionsList({ days: period, limit: 10000 }).map((r) => ({
        sessionId: r.id,
        title: r.title ?? r.slug ?? '',
        project: r.projectName,
        entrypoint: r.entrypoint ?? '',
        startedAt: r.startedAt ?? '',
        endedAt: r.endedAt ?? '',
        messages: r.messageCount ?? 0,
        inputTokens: r.totalInputTokens ?? 0,
        outputTokens: r.totalOutputTokens ?? 0,
        cost: (r.totalCost ?? 0).toFixed(4),
      }))
      csv = toCsv(rows, [
        { key: 'sessionId', label: 'Session ID' },
        { key: 'title', label: 'Title' },
        { key: 'project', label: 'Project' },
        { key: 'entrypoint', label: 'Entry' },
        { key: 'startedAt', label: 'Started' },
        { key: 'endedAt', label: 'Ended' },
        { key: 'messages', label: 'Messages' },
        { key: 'inputTokens', label: 'Input Tokens' },
        { key: 'outputTokens', label: 'Output Tokens' },
        { key: 'cost', label: 'Cost (USD)' },
      ])
      break
    }
    case 'models': {
      const rows = getModelStats(period).map((r) => ({
        model: r.model,
        messages: r.messageCount,
        inputTokens: r.inputTokens,
        outputTokens: r.outputTokens,
        cacheReadTokens: r.cacheReadTokens,
        cacheCreationTokens: r.cacheCreationTokens,
        cost: r.cost.toFixed(4),
      }))
      csv = toCsv(rows, [
        { key: 'model', label: 'Model' },
        { key: 'messages', label: 'Messages' },
        { key: 'inputTokens', label: 'Input Tokens' },
        { key: 'outputTokens', label: 'Output Tokens' },
        { key: 'cacheReadTokens', label: 'Cache Read Tokens' },
        { key: 'cacheCreationTokens', label: 'Cache Creation Tokens' },
        { key: 'cost', label: 'Cost (USD)' },
      ])
      break
    }
    case 'daily': {
      const rows = getDailyUsage(period).map((r) => ({
        date: r.date,
        inputTokens: r.inputTokens,
        outputTokens: r.outputTokens,
        cacheReadTokens: r.cacheReadTokens,
        cacheCreationTokens: r.cacheCreationTokens,
        cost: r.cost.toFixed(4),
      }))
      csv = toCsv(rows, [
        { key: 'date', label: 'Date' },
        { key: 'inputTokens', label: 'Input Tokens' },
        { key: 'outputTokens', label: 'Output Tokens' },
        { key: 'cacheReadTokens', label: 'Cache Read Tokens' },
        { key: 'cacheCreationTokens', label: 'Cache Creation Tokens' },
        { key: 'cost', label: 'Cost (USD)' },
      ])
      break
    }
    default:
      return NextResponse.json({ error: `unknown type: ${type}` }, { status: 400 })
  }

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
