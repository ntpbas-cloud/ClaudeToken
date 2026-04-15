import { getSetting, setSetting, getCurrentMonthSpend } from '~/lib/queries'
import { generateInsights } from '~/lib/insights'
import { formatCost, formatPercent } from '~/lib/format'
import { eq, and, gte, sql } from 'drizzle-orm'
import { getDb } from '~/lib/db/client'
import { messages } from '~/lib/db/schema'

interface DailySummary {
  text: string
  yesterdayCost: number
  monthCost: number
  monthBudget: number | null
}

export function buildDailySummary(): DailySummary {
  const db = getDb()
  const now = new Date()
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const row = db.select({
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    msgs: sql<number>`count(*)`,
  }).from(messages)
    .where(and(
      gte(messages.timestamp, yesterday.toISOString()),
      sql`${messages.timestamp} < ${today.toISOString()}`,
      eq(messages.isSidechain, false),
    ))
    .get()!

  const monthSpend = getCurrentMonthSpend()
  const budgetRaw = getSetting('monthlyBudget')
  const budget = budgetRaw ? Number(budgetRaw) : null

  const insights = generateInsights().slice(0, 3)

  const lines: string[] = []
  lines.push(`*Claude Usage — ${yesterday.toISOString().slice(0, 10)}*`)
  lines.push(`Yesterday: ${formatCost(row.cost)} · ${row.msgs.toLocaleString()} messages`)
  if (budget && budget > 0) {
    const pct = monthSpend.cost / budget
    const alert = pct >= 1 ? ' ⚠️ OVER BUDGET' : pct >= 0.8 ? ' ⚠️ near limit' : ''
    lines.push(`This month: ${formatCost(monthSpend.cost)} / ${formatCost(budget)} (${formatPercent(pct)})${alert}`)
  } else {
    lines.push(`This month: ${formatCost(monthSpend.cost)}`)
  }
  if (insights.length > 0) {
    lines.push('')
    for (const i of insights) lines.push(`• ${i.title}`)
  }

  return {
    text: lines.join('\n'),
    yesterdayCost: row.cost,
    monthCost: monthSpend.cost,
    monthBudget: budget,
  }
}

export async function sendWebhook(text: string, url: string): Promise<{ ok: boolean; status: number }> {
  const body = JSON.stringify({ text, content: text })
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
    return { ok: res.ok, status: res.status }
  } catch (e) {
    return { ok: false, status: 0 }
  }
}

function lastSentKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

let scheduled = false

export function scheduleNotifier() {
  if (scheduled) return
  scheduled = true

  const tick = async () => {
    try {
      const enabled = getSetting('notifyEnabled')
      const url = getSetting('webhookUrl')
      const hourRaw = getSetting('notifyHour')
      if (enabled !== '1' || !url) return

      const hour = hourRaw ? Number(hourRaw) : 9
      const now = new Date()
      if (now.getHours() < hour) return

      const today = lastSentKey(now)
      const lastSent = getSetting('lastNotifiedDay')
      if (lastSent === today) return

      const summary = buildDailySummary()
      const result = await sendWebhook(summary.text, url)
      if (result.ok) {
        setSetting('lastNotifiedDay', today)
        console.log(`[notifier] sent daily summary to webhook (${today})`)
      } else {
        console.error(`[notifier] webhook failed status=${result.status}`)
      }
    } catch (e) {
      console.error('[notifier] error:', (e as Error).message)
    }
  }

  setTimeout(tick, 15_000)
  setInterval(tick, 30 * 60 * 1000)
}
