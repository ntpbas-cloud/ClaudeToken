import { eq, and, gte, sql, desc, asc } from 'drizzle-orm'
import { getDb } from '~/lib/db/client'
import { messages, sessions, projects } from '~/lib/db/schema'
import { formatCost, formatTokens, formatPercent } from '~/lib/format'
import { getModelDisplayName } from '~/lib/pricing'

export interface PatternInsight {
  kind: 'good' | 'bad' | 'tip'
  title: string
  detail: string
  metric?: string
}

export interface SessionPattern {
  id: string
  title: string
  projectName: string
  model: string
  messageCount: number
  cost: number
  cacheHitRate: number
  avgInputPerMsg: number
  avgOutputPerMsg: number
  costPerMsg: number
}

export function analyzePatterns(): {
  insights: PatternInsight[]
  highCache: SessionPattern[]
  lowCache: SessionPattern[]
  cheapest: SessionPattern[]
  expensive: SessionPattern[]
} {
  const db = getDb()
  const cutoff30 = new Date(Date.now() - 30 * 86400_000).toISOString()

  // Get sessions with 5+ messages for meaningful analysis
  const raw = db.select({
    sessionId: messages.sessionId,
    model: messages.model,
    messageCount: sql<number>`count(*)`,
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    inputTokens: sql<number>`coalesce(sum(${messages.inputTokens}), 0)`,
    outputTokens: sql<number>`coalesce(sum(${messages.outputTokens}), 0)`,
    cacheReadTokens: sql<number>`coalesce(sum(${messages.cacheReadTokens}), 0)`,
    cacheCreationTokens: sql<number>`coalesce(sum(${messages.cacheCreationTokens}), 0)`,
  }).from(messages)
    .where(and(
      gte(messages.timestamp, cutoff30),
      eq(messages.isSidechain, false),
    ))
    .groupBy(messages.sessionId, messages.model)
    .having(sql`count(*) >= 5`)
    .all()

  // Enrich with session/project info
  const enriched: SessionPattern[] = []
  for (const r of raw) {
    const sess = db.select({
      title: sessions.title,
      slug: sessions.slug,
      projectName: projects.displayName,
    }).from(sessions)
      .innerJoin(projects, eq(sessions.projectId, projects.id))
      .where(eq(sessions.id, r.sessionId))
      .get()
    if (!sess) continue

    const total = r.inputTokens + r.cacheReadTokens + r.cacheCreationTokens
    enriched.push({
      id: r.sessionId,
      title: sess.title ?? sess.slug ?? r.sessionId.slice(0, 8),
      projectName: sess.projectName,
      model: getModelDisplayName(r.model),
      messageCount: r.messageCount,
      cost: r.cost,
      cacheHitRate: total > 0 ? r.cacheReadTokens / total : 0,
      avgInputPerMsg: r.messageCount > 0 ? r.inputTokens / r.messageCount : 0,
      avgOutputPerMsg: r.messageCount > 0 ? r.outputTokens / r.messageCount : 0,
      costPerMsg: r.messageCount > 0 ? r.cost / r.messageCount : 0,
    })
  }

  // Sort into buckets
  const sorted = [...enriched]
  const byCache = sorted.sort((a, b) => b.cacheHitRate - a.cacheHitRate)
  const highCache = byCache.filter((s) => s.cacheHitRate >= 0.5).slice(0, 5)
  const lowCache = byCache.filter((s) => s.cacheHitRate < 0.3).reverse().slice(0, 5)
  const byCost = [...enriched].sort((a, b) => a.costPerMsg - b.costPerMsg)
  const cheapest = byCost.slice(0, 5)
  const expensive = byCost.reverse().slice(0, 5)

  // Generate insights
  const insights: PatternInsight[] = []

  if (highCache.length > 0 && lowCache.length > 0) {
    const avgHigh = highCache.reduce((s, p) => s + p.avgInputPerMsg, 0) / highCache.length
    const avgLow = lowCache.reduce((s, p) => s + p.avgInputPerMsg, 0) / lowCache.length
    if (avgHigh > avgLow * 1.3) {
      insights.push({
        kind: 'tip',
        title: 'High-cache sessions have larger input context',
        detail: `Sessions with >50% cache hit average ${formatTokens(Math.round(avgHigh))} input/msg vs ${formatTokens(Math.round(avgLow))} for low-cache sessions. Larger, stable context = better cache reuse.`,
        metric: `${formatTokens(Math.round(avgHigh))} vs ${formatTokens(Math.round(avgLow))}`,
      })
    }
  }

  if (highCache.length > 0) {
    const avgHitCost = highCache.reduce((s, p) => s + p.costPerMsg, 0) / highCache.length
    const avgAll = enriched.length > 0 ? enriched.reduce((s, p) => s + p.costPerMsg, 0) / enriched.length : 0
    if (avgAll > 0 && avgHitCost < avgAll * 0.7) {
      insights.push({
        kind: 'good',
        title: 'Good caching saves money',
        detail: `Sessions with high cache hit rate cost ${formatCost(avgHitCost)}/msg vs ${formatCost(avgAll)}/msg overall — ${formatPercent(1 - avgHitCost / avgAll)} cheaper.`,
      })
    }
  }

  if (expensive.length > 0 && cheapest.length > 0) {
    const mostExpensive = expensive[0]
    const leastExpensive = cheapest[0]
    if (mostExpensive.costPerMsg > leastExpensive.costPerMsg * 5) {
      insights.push({
        kind: 'bad',
        title: `Big cost spread: ${formatCost(leastExpensive.costPerMsg)} → ${formatCost(mostExpensive.costPerMsg)} per message`,
        detail: `Cheapest: "${leastExpensive.title}" (${leastExpensive.model}). Most expensive: "${mostExpensive.title}" (${mostExpensive.model}). Check if the expensive session could use a smaller model.`,
      })
    }
  }

  // Model efficiency
  const modelGroups = new Map<string, { cost: number; msgs: number; sessions: number }>()
  for (const s of enriched) {
    const existing = modelGroups.get(s.model) ?? { cost: 0, msgs: 0, sessions: 0 }
    existing.cost += s.cost
    existing.msgs += s.messageCount
    existing.sessions++
    modelGroups.set(s.model, existing)
  }
  const modelList = [...modelGroups.entries()].sort((a, b) => b[1].cost - a[1].cost)
  if (modelList.length > 1) {
    const [topName, top] = modelList[0]
    const topCpm = top.msgs > 0 ? top.cost / top.msgs : 0
    const [cheapName, cheap] = modelList[modelList.length - 1]
    const cheapCpm = cheap.msgs > 0 ? cheap.cost / cheap.msgs : 0
    if (topCpm > cheapCpm * 2) {
      insights.push({
        kind: 'tip',
        title: `${topName} costs ${(topCpm / cheapCpm).toFixed(1)}x more per message than ${cheapName}`,
        detail: `${topName}: ${formatCost(topCpm)}/msg across ${top.sessions} sessions. ${cheapName}: ${formatCost(cheapCpm)}/msg. Consider routing simpler tasks to ${cheapName}.`,
      })
    }
  }

  if (insights.length === 0 && enriched.length > 0) {
    insights.push({
      kind: 'good',
      title: 'Usage patterns look healthy',
      detail: `Analyzed ${enriched.length} sessions — no major cost or cache anomalies detected.`,
    })
  }

  return { insights, highCache, lowCache, cheapest, expensive }
}
