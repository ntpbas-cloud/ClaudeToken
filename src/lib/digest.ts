import { eq, and, gte, sql, desc } from 'drizzle-orm'
import { getDb } from '~/lib/db/client'
import { messages, sessions, projects, digests } from '~/lib/db/schema'
import { formatCost, formatTokens, formatPercent } from '~/lib/format'
import { getModelDisplayName } from '~/lib/pricing'

export interface DigestRow {
  week: string
  content: string
  cost: number
  messageCount: number
  startedAt: string | null
  endedAt: string | null
  createdAt: string
}

export function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

export function weekBoundaries(date: Date): { start: Date; end: Date } {
  const d = new Date(date)
  const day = d.getDay()
  const diff = (day + 6) % 7
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff)
  const end = new Date(start.getTime() + 7 * 86400_000)
  return { start, end }
}

export function generateWeeklyDigest(reference: Date = new Date()): DigestRow {
  const db = getDb()
  const { start, end } = weekBoundaries(reference)
  const week = isoWeekKey(start)
  const startIso = start.toISOString()
  const endIso = end.toISOString()

  const kpi = db.select({
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    messageCount: sql<number>`count(*)`,
    inputTokens: sql<number>`coalesce(sum(${messages.inputTokens}), 0)`,
    outputTokens: sql<number>`coalesce(sum(${messages.outputTokens}), 0)`,
    cacheReadTokens: sql<number>`coalesce(sum(${messages.cacheReadTokens}), 0)`,
    cacheCreationTokens: sql<number>`coalesce(sum(${messages.cacheCreationTokens}), 0)`,
    sessions: sql<number>`count(distinct ${messages.sessionId})`,
  }).from(messages).where(and(
    gte(messages.timestamp, startIso),
    sql`${messages.timestamp} < ${endIso}`,
    eq(messages.isSidechain, false),
  )).get()!

  const topProjects = db.select({
    name: projects.displayName,
    cost: sql<number>`coalesce(sum(${sessions.totalCost}), 0)`,
    sessions: sql<number>`count(distinct ${sessions.id})`,
  }).from(sessions)
    .innerJoin(projects, eq(sessions.projectId, projects.id))
    .where(and(
      gte(sessions.startedAt, startIso),
      sql`${sessions.startedAt} < ${endIso}`,
    ))
    .groupBy(projects.id)
    .orderBy(desc(sql`sum(${sessions.totalCost})`))
    .limit(5)
    .all()

  const modelMix = db.select({
    model: messages.model,
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    messages: sql<number>`count(*)`,
  }).from(messages)
    .where(and(
      gte(messages.timestamp, startIso),
      sql`${messages.timestamp} < ${endIso}`,
      eq(messages.isSidechain, false),
    ))
    .groupBy(messages.model)
    .orderBy(desc(sql`sum(${messages.estimatedCostUsd})`))
    .all()

  const totalTokens =
    kpi.inputTokens + kpi.outputTokens + kpi.cacheReadTokens + kpi.cacheCreationTokens
  const tokensWithCache = kpi.inputTokens + kpi.cacheReadTokens + kpi.cacheCreationTokens
  const hitRate = tokensWithCache > 0 ? kpi.cacheReadTokens / tokensWithCache : 0

  const lines: string[] = []
  lines.push(`# Week ${week} Digest`)
  lines.push('')
  lines.push(`**Period:** ${start.toISOString().slice(0, 10)} → ${new Date(end.getTime() - 1).toISOString().slice(0, 10)}`)
  lines.push('')
  lines.push('## Summary')
  lines.push(`- Cost: **${formatCost(kpi.cost)}**`)
  lines.push(`- Messages: **${kpi.messageCount.toLocaleString()}** across ${kpi.sessions} sessions`)
  lines.push(`- Tokens: **${formatTokens(totalTokens)}** (input ${formatTokens(kpi.inputTokens)}, output ${formatTokens(kpi.outputTokens)})`)
  lines.push(`- Cache hit rate: **${formatPercent(hitRate)}**`)

  if (topProjects.length > 0) {
    lines.push('')
    lines.push('## Top Projects')
    for (const p of topProjects) {
      lines.push(`- **${p.name}** — ${formatCost(p.cost)} across ${p.sessions} session${p.sessions === 1 ? '' : 's'}`)
    }
  }

  if (modelMix.length > 0) {
    lines.push('')
    lines.push('## Model Mix')
    for (const m of modelMix) {
      const share = kpi.cost > 0 ? formatPercent(m.cost / kpi.cost) : '0%'
      lines.push(`- **${getModelDisplayName(m.model)}** — ${formatCost(m.cost)} (${share}) · ${m.messages} msgs`)
    }
  }

  const content = lines.join('\n')
  const createdAt = new Date().toISOString()

  db.insert(digests).values({
    week, content,
    cost: kpi.cost, messageCount: kpi.messageCount,
    startedAt: startIso, endedAt: endIso, createdAt,
  }).onConflictDoUpdate({
    target: digests.week,
    set: { content, cost: kpi.cost, messageCount: kpi.messageCount, createdAt },
  }).run()

  return {
    week, content,
    cost: kpi.cost, messageCount: kpi.messageCount,
    startedAt: startIso, endedAt: endIso, createdAt,
  }
}

export function getDigest(week: string): DigestRow | undefined {
  return getDb().select().from(digests).where(eq(digests.week, week)).get() as DigestRow | undefined
}

export function listDigests(): DigestRow[] {
  return getDb().select().from(digests).orderBy(desc(digests.week)).all() as DigestRow[]
}

export function ensureCurrentWeekDigest(): DigestRow {
  const week = isoWeekKey(new Date())
  const existing = getDigest(week)
  if (existing) return existing
  return generateWeeklyDigest()
}

let scheduled = false

export function scheduleDigests() {
  if (scheduled) return
  scheduled = true

  const runCheck = () => {
    try {
      const row = ensureCurrentWeekDigest()
      const prev = new Date(Date.now() - 7 * 86400_000)
      const prevWeek = isoWeekKey(prev)
      if (!getDigest(prevWeek)) generateWeeklyDigest(prev)
      console.log(`[digest] ensured ${row.week}`)
    } catch (e) {
      console.error('[digest] error:', (e as Error).message)
    }
  }

  setTimeout(runCheck, 10_000)
  setInterval(runCheck, 6 * 60 * 60 * 1000)
}
