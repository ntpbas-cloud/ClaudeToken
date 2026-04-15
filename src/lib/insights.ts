import { eq, and, gte, sql, desc } from 'drizzle-orm'
import { getDb } from '~/lib/db/client'
import { messages, sessions, projects } from '~/lib/db/schema'
import { formatCost, formatPercent, formatTokens } from '~/lib/format'
import { getModelDisplayName, getModelPricing } from '~/lib/pricing'

export interface Insight {
  kind: 'info' | 'warn' | 'tip' | 'success'
  title: string
  detail: string
}

export function generateInsights(): Insight[] {
  const db = getDb()
  const out: Insight[] = []

  const now = new Date()
  const week1Start = new Date(now.getTime() - 7 * 86400_000).toISOString()
  const week2Start = new Date(now.getTime() - 14 * 86400_000).toISOString()

  const thisWeek = db.select({
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    msgs: sql<number>`count(*)`,
  }).from(messages)
    .where(and(gte(messages.timestamp, week1Start), eq(messages.isSidechain, false)))
    .get()

  const lastWeek = db.select({
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    msgs: sql<number>`count(*)`,
  }).from(messages)
    .where(and(
      gte(messages.timestamp, week2Start),
      sql`${messages.timestamp} < ${week1Start}`,
      eq(messages.isSidechain, false),
    ))
    .get()

  if (thisWeek && lastWeek && lastWeek.cost > 0.01) {
    const delta = thisWeek.cost - lastWeek.cost
    const pct = delta / lastWeek.cost
    if (Math.abs(pct) >= 0.2) {
      out.push({
        kind: pct > 0 ? 'warn' : 'success',
        title: `Week-over-week cost ${pct > 0 ? 'up' : 'down'} ${formatPercent(Math.abs(pct))}`,
        detail: `${formatCost(thisWeek.cost)} this week vs ${formatCost(lastWeek.cost)} last week (${delta >= 0 ? '+' : ''}${formatCost(delta)})`,
      })
    }
  }

  const models30 = db.select({
    model: messages.model,
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    inputTokens: sql<number>`coalesce(sum(${messages.inputTokens}), 0)`,
    outputTokens: sql<number>`coalesce(sum(${messages.outputTokens}), 0)`,
    cacheReadTokens: sql<number>`coalesce(sum(${messages.cacheReadTokens}), 0)`,
    cacheCreationTokens: sql<number>`coalesce(sum(${messages.cacheCreationTokens}), 0)`,
  }).from(messages)
    .where(and(
      gte(messages.timestamp, new Date(now.getTime() - 30 * 86400_000).toISOString()),
      eq(messages.isSidechain, false),
    ))
    .groupBy(messages.model)
    .all()

  const opusModels = models30.filter((m) => m.model.includes('opus'))
  const opusCost = opusModels.reduce((s, m) => s + m.cost, 0)
  const totalCost = models30.reduce((s, m) => s + m.cost, 0)

  if (totalCost > 1 && opusCost / totalCost > 0.5) {
    const opus = opusModels[0]
    if (opus) {
      const sonnet = getModelPricing('claude-sonnet-4-6')
      const altCost = (opus.inputTokens * sonnet.input + opus.outputTokens * sonnet.output +
        opus.cacheReadTokens * sonnet.cacheRead + opus.cacheCreationTokens * sonnet.cacheWrite1h) / 1_000_000
      const savings = opus.cost - altCost
      if (savings > 0.5) {
        out.push({
          kind: 'tip',
          title: `${getModelDisplayName(opus.model)} dominates your spend`,
          detail: `Switching ${formatPercent(opusCost / totalCost)} Opus traffic to Sonnet 4.6 could save ~${formatCost(savings)} over 30 days.`,
        })
      }
    }
  }

  for (const m of models30) {
    const withCache = m.inputTokens + m.cacheReadTokens + m.cacheCreationTokens
    if (withCache < 10000) continue
    const hit = m.cacheReadTokens / withCache
    if (hit < 0.3 && m.cost > 0.5) {
      out.push({
        kind: 'warn',
        title: `Low cache hit rate on ${getModelDisplayName(m.model)}`,
        detail: `${formatPercent(hit)} hit rate — prompts likely vary too much. Keeping the system prompt + large context stable boosts cache reuse.`,
      })
      break
    }
  }

  const topProject = db.select({
    name: projects.displayName,
    cost: sql<number>`coalesce(sum(${sessions.totalCost}), 0)`,
  }).from(sessions)
    .innerJoin(projects, eq(sessions.projectId, projects.id))
    .where(gte(sessions.startedAt, new Date(now.getTime() - 30 * 86400_000).toISOString()))
    .groupBy(projects.id)
    .orderBy(desc(sql`sum(${sessions.totalCost})`))
    .limit(1)
    .get()

  if (topProject && totalCost > 0.01 && topProject.cost / totalCost > 0.5) {
    out.push({
      kind: 'info',
      title: `"${topProject.name}" is your most expensive project`,
      detail: `${formatPercent(topProject.cost / totalCost)} of your 30-day spend (${formatCost(topProject.cost)}).`,
    })
  }

  const peakHour = db.select({
    hour: sql<number>`cast(strftime('%H', ${messages.timestamp}) as integer)`.as('hour'),
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    msgs: sql<number>`count(*)`,
  }).from(messages)
    .where(and(
      gte(messages.timestamp, new Date(now.getTime() - 30 * 86400_000).toISOString()),
      eq(messages.isSidechain, false),
    ))
    .groupBy(sql`strftime('%H', ${messages.timestamp})`)
    .orderBy(desc(sql`sum(${messages.estimatedCostUsd})`))
    .limit(1)
    .get()

  if (peakHour && peakHour.msgs > 50) {
    const h = peakHour.hour
    const window = `${h}:00–${(h + 1) % 24}:00`
    out.push({
      kind: 'info',
      title: `Peak usage ${window}`,
      detail: `${peakHour.msgs.toLocaleString()} messages, ${formatCost(peakHour.cost)} this window over the last 30 days.`,
    })
  }

  if (out.length === 0 && totalCost > 0) {
    out.push({
      kind: 'success',
      title: 'Nothing unusual',
      detail: `Healthy usage pattern over 30 days — ${formatCost(totalCost)} across ${formatTokens(models30.reduce((s, m) => s + m.inputTokens + m.outputTokens, 0))} tokens.`,
    })
  }

  return out.slice(0, 5)
}
