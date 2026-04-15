import { eq, and, gte, sql, desc } from 'drizzle-orm'
import { getDb } from '~/lib/db/client'
import { messages, sessions, projects, syncState, sessionTags } from '~/lib/db/schema'

export type Period = 30 | 90 | null

function cutoffFor(days: Period): string | null {
  if (!days) return null
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}

export function getOverview(days: Period) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(messages.timestamp, cutoff) : sql`1=1`
  const notSidechain = eq(messages.isSidechain, false)

  const kpi = db.select({
    totalInputTokens: sql<number>`coalesce(sum(${messages.inputTokens}), 0)`,
    totalOutputTokens: sql<number>`coalesce(sum(${messages.outputTokens}), 0)`,
    totalCacheCreationTokens: sql<number>`coalesce(sum(${messages.cacheCreationTokens}), 0)`,
    totalCacheReadTokens: sql<number>`coalesce(sum(${messages.cacheReadTokens}), 0)`,
    totalCost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    messageCount: sql<number>`count(*)`,
    activeSessions: sql<number>`count(distinct ${messages.sessionId})`,
  }).from(messages).where(and(timeFilter, notSidechain)).get()!

  const activeProjects = db.select({ count: sql<number>`count(distinct ${sessions.projectId})` })
    .from(sessions).innerJoin(messages, eq(messages.sessionId, sessions.id))
    .where(and(timeFilter, notSidechain)).get()

  const total = kpi.totalInputTokens + kpi.totalOutputTokens + kpi.totalCacheCreationTokens + kpi.totalCacheReadTokens
  const withCache = kpi.totalInputTokens + kpi.totalCacheReadTokens + kpi.totalCacheCreationTokens
  const cacheHitRate = withCache > 0 ? kpi.totalCacheReadTokens / withCache : 0

  return { ...kpi, totalTokens: total, cacheHitRate, activeProjects: activeProjects?.count ?? 0 }
}

export function getDailyUsage(days: Period) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(messages.timestamp, cutoff) : sql`1=1`
  return db.select({
    date: sql<string>`substr(${messages.timestamp}, 1, 10)`.as('date'),
    inputTokens: sql<number>`coalesce(sum(${messages.inputTokens}), 0)`,
    outputTokens: sql<number>`coalesce(sum(${messages.outputTokens}), 0)`,
    cacheCreationTokens: sql<number>`coalesce(sum(${messages.cacheCreationTokens}), 0)`,
    cacheReadTokens: sql<number>`coalesce(sum(${messages.cacheReadTokens}), 0)`,
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
  }).from(messages)
    .where(and(timeFilter, eq(messages.isSidechain, false)))
    .groupBy(sql`substr(${messages.timestamp}, 1, 10)`)
    .orderBy(sql`substr(${messages.timestamp}, 1, 10)`)
    .all()
}

export function getModelStats(days: Period) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(messages.timestamp, cutoff) : sql`1=1`
  return db.select({
    model: messages.model,
    inputTokens: sql<number>`coalesce(sum(${messages.inputTokens}), 0)`,
    outputTokens: sql<number>`coalesce(sum(${messages.outputTokens}), 0)`,
    cacheCreationTokens: sql<number>`coalesce(sum(${messages.cacheCreationTokens}), 0)`,
    cacheReadTokens: sql<number>`coalesce(sum(${messages.cacheReadTokens}), 0)`,
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    messageCount: sql<number>`count(*)`,
  }).from(messages)
    .where(and(timeFilter, eq(messages.isSidechain, false)))
    .groupBy(messages.model)
    .orderBy(desc(sql`sum(${messages.estimatedCostUsd})`))
    .all()
}

export function getTopProjects(days: Period, limit = 5) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(sessions.startedAt, cutoff) : sql`1=1`
  return db.select({
    displayName: projects.displayName,
    sessionCount: sql<number>`count(distinct ${sessions.id})`,
    cost: sql<number>`coalesce(sum(${sessions.totalCost}), 0)`,
    lastActiveAt: projects.lastActiveAt,
  }).from(projects)
    .leftJoin(sessions, eq(sessions.projectId, projects.id))
    .where(timeFilter)
    .groupBy(projects.id)
    .orderBy(desc(sql`sum(${sessions.totalCost})`))
    .limit(limit)
    .all()
}

export function getLastSyncAt(): string | null {
  const row = getDb().select().from(syncState).where(eq(syncState.key, 'lastSyncAt')).get()
  return row?.value ?? null
}

export function getSetting(key: string): string | null {
  const row = getDb().select().from(syncState).where(eq(syncState.key, `settings.${key}`)).get()
  return row?.value ?? null
}

export function setSetting(key: string, value: string): void {
  const now = new Date().toISOString()
  getDb().insert(syncState)
    .values({ key: `settings.${key}`, value, updatedAt: now })
    .onConflictDoUpdate({ target: syncState.key, set: { value, updatedAt: now } })
    .run()
}

export function getSessionTags(sessionId: string): string[] {
  return getDb().select({ tag: sessionTags.tag })
    .from(sessionTags)
    .where(eq(sessionTags.sessionId, sessionId))
    .orderBy(sessionTags.tag)
    .all()
    .map((r) => r.tag)
}

export function addSessionTag(sessionId: string, tag: string): void {
  const clean = tag.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 40)
  if (!clean) return
  getDb().insert(sessionTags).values({
    sessionId, tag: clean, createdAt: new Date().toISOString(),
  }).onConflictDoNothing().run()
}

export function removeSessionTag(sessionId: string, tag: string): void {
  getDb().delete(sessionTags)
    .where(and(eq(sessionTags.sessionId, sessionId), eq(sessionTags.tag, tag)))
    .run()
}

export function getTagsWithStats(days: Period) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(sessions.startedAt, cutoff) : sql`1=1`
  return db.select({
    tag: sessionTags.tag,
    sessionCount: sql<number>`count(distinct ${sessions.id})`,
    messageCount: sql<number>`coalesce(sum(${sessions.messageCount}), 0)`,
    totalCost: sql<number>`coalesce(sum(${sessions.totalCost}), 0)`,
  }).from(sessionTags)
    .innerJoin(sessions, eq(sessions.id, sessionTags.sessionId))
    .where(timeFilter)
    .groupBy(sessionTags.tag)
    .orderBy(desc(sql`sum(${sessions.totalCost})`))
    .all()
}

export function getSessionsByTag(tag: string, days: Period) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(sessions.startedAt, cutoff) : sql`1=1`
  return db.select({
    id: sessions.id,
    title: sessions.title,
    slug: sessions.slug,
    entrypoint: sessions.entrypoint,
    startedAt: sessions.startedAt,
    endedAt: sessions.endedAt,
    messageCount: sessions.messageCount,
    totalCost: sessions.totalCost,
    totalInputTokens: sessions.totalInputTokens,
    totalOutputTokens: sessions.totalOutputTokens,
    projectId: sessions.projectId,
    projectName: projects.displayName,
  }).from(sessionTags)
    .innerJoin(sessions, eq(sessions.id, sessionTags.sessionId))
    .innerJoin(projects, eq(sessions.projectId, projects.id))
    .where(and(eq(sessionTags.tag, tag), timeFilter))
    .orderBy(desc(sessions.startedAt))
    .all()
}

export function getAllKnownTags(): string[] {
  return getDb().selectDistinct({ tag: sessionTags.tag })
    .from(sessionTags)
    .orderBy(sessionTags.tag)
    .all()
    .map((r) => r.tag)
}

export function getCurrentMonthSpend(): { cost: number; startOfMonth: string } {
  const db = getDb()
  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const row = db.select({
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
  }).from(messages)
    .where(and(gte(messages.timestamp, startOfMonth), eq(messages.isSidechain, false)))
    .get()
  return { cost: row?.cost ?? 0, startOfMonth }
}

export function getProjectsList(days: Period, search?: string) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(sessions.startedAt, cutoff) : sql`1=1`
  const searchFilter = search ? sql`lower(${projects.displayName}) like ${'%' + search.toLowerCase() + '%'}` : sql`1=1`
  return db.select({
    id: projects.id,
    displayName: projects.displayName,
    cwd: projects.cwd,
    lastActiveAt: projects.lastActiveAt,
    firstSeenAt: projects.firstSeenAt,
    sessionCount: sql<number>`count(distinct ${sessions.id})`,
    messageCount: sql<number>`coalesce(sum(${sessions.messageCount}), 0)`,
    totalInputTokens: sql<number>`coalesce(sum(${sessions.totalInputTokens}), 0)`,
    totalOutputTokens: sql<number>`coalesce(sum(${sessions.totalOutputTokens}), 0)`,
    totalCacheReadTokens: sql<number>`coalesce(sum(${sessions.totalCacheReadTokens}), 0)`,
    totalCacheCreationTokens: sql<number>`coalesce(sum(${sessions.totalCacheCreationTokens}), 0)`,
    totalCost: sql<number>`coalesce(sum(${sessions.totalCost}), 0)`,
  }).from(projects)
    .leftJoin(sessions, and(eq(sessions.projectId, projects.id), timeFilter))
    .where(searchFilter)
    .groupBy(projects.id)
    .orderBy(desc(sql`sum(${sessions.totalCost})`))
    .all()
}

export function getProjectById(id: string) {
  return getDb().select().from(projects).where(eq(projects.id, id)).get()
}

export function getProjectDailyUsage(projectId: string, days: Period) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(messages.timestamp, cutoff) : sql`1=1`
  return db.select({
    date: sql<string>`substr(${messages.timestamp}, 1, 10)`.as('date'),
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    inputTokens: sql<number>`coalesce(sum(${messages.inputTokens}), 0)`,
    outputTokens: sql<number>`coalesce(sum(${messages.outputTokens}), 0)`,
    cacheCreationTokens: sql<number>`coalesce(sum(${messages.cacheCreationTokens}), 0)`,
    cacheReadTokens: sql<number>`coalesce(sum(${messages.cacheReadTokens}), 0)`,
  }).from(messages)
    .innerJoin(sessions, eq(messages.sessionId, sessions.id))
    .where(and(eq(sessions.projectId, projectId), timeFilter, eq(messages.isSidechain, false)))
    .groupBy(sql`substr(${messages.timestamp}, 1, 10)`)
    .orderBy(sql`substr(${messages.timestamp}, 1, 10)`)
    .all()
}

export function getSessionsList(opts: { days: Period; projectId?: string; search?: string; limit?: number }) {
  const db = getDb()
  const cutoff = cutoffFor(opts.days)
  const conditions = []
  if (cutoff) conditions.push(gte(sessions.startedAt, cutoff))
  if (opts.projectId) conditions.push(eq(sessions.projectId, opts.projectId))
  if (opts.search) {
    conditions.push(sql`(lower(coalesce(${sessions.title}, '')) like ${'%' + opts.search.toLowerCase() + '%'} or lower(coalesce(${sessions.slug}, '')) like ${'%' + opts.search.toLowerCase() + '%'})`)
  }
  const where = conditions.length ? and(...conditions) : sql`1=1`
  return db.select({
    id: sessions.id,
    title: sessions.title,
    slug: sessions.slug,
    entrypoint: sessions.entrypoint,
    startedAt: sessions.startedAt,
    endedAt: sessions.endedAt,
    messageCount: sessions.messageCount,
    totalCost: sessions.totalCost,
    totalInputTokens: sessions.totalInputTokens,
    totalOutputTokens: sessions.totalOutputTokens,
    projectId: sessions.projectId,
    projectName: projects.displayName,
  }).from(sessions)
    .innerJoin(projects, eq(sessions.projectId, projects.id))
    .where(where)
    .orderBy(desc(sessions.startedAt))
    .limit(opts.limit ?? 100)
    .all()
}

export function getSessionById(id: string) {
  const db = getDb()
  return db.select({
    id: sessions.id,
    title: sessions.title,
    slug: sessions.slug,
    entrypoint: sessions.entrypoint,
    startedAt: sessions.startedAt,
    endedAt: sessions.endedAt,
    messageCount: sessions.messageCount,
    totalCost: sessions.totalCost,
    totalInputTokens: sessions.totalInputTokens,
    totalOutputTokens: sessions.totalOutputTokens,
    totalCacheCreationTokens: sessions.totalCacheCreationTokens,
    totalCacheReadTokens: sessions.totalCacheReadTokens,
    projectId: sessions.projectId,
    projectName: projects.displayName,
  }).from(sessions)
    .innerJoin(projects, eq(sessions.projectId, projects.id))
    .where(eq(sessions.id, id))
    .get()
}

export function getSessionMessages(sessionId: string, limit = 500) {
  return getDb().select().from(messages)
    .where(eq(messages.sessionId, sessionId))
    .orderBy(messages.timestamp)
    .limit(limit)
    .all()
}

export function getHourlyHeatmap(days: Period) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(messages.timestamp, cutoff) : sql`1=1`
  return db.select({
    dow: sql<number>`cast(strftime('%w', ${messages.timestamp}) as integer)`.as('dow'),
    hour: sql<number>`cast(strftime('%H', ${messages.timestamp}) as integer)`.as('hour'),
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
    messageCount: sql<number>`count(*)`,
  }).from(messages)
    .where(and(timeFilter, eq(messages.isSidechain, false)))
    .groupBy(sql`strftime('%w', ${messages.timestamp})`, sql`strftime('%H', ${messages.timestamp})`)
    .all()
}

export function getEntrypointStats(days: Period) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const timeFilter = cutoff ? gte(sessions.startedAt, cutoff) : sql`1=1`
  return db.select({
    entrypoint: sessions.entrypoint,
    sessionCount: sql<number>`count(*)`,
    totalCost: sql<number>`coalesce(sum(${sessions.totalCost}), 0)`,
    messageCount: sql<number>`coalesce(sum(${sessions.messageCount}), 0)`,
  }).from(sessions)
    .where(timeFilter)
    .groupBy(sessions.entrypoint)
    .orderBy(desc(sql`sum(${sessions.totalCost})`))
    .all()
}

export function getForecast(days: Period = 30) {
  const db = getDb()
  const cutoff = cutoffFor(days)
  const rows = db.select({
    date: sql<string>`substr(${messages.timestamp}, 1, 10)`.as('date'),
    cost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
  }).from(messages)
    .where(and(cutoff ? gte(messages.timestamp, cutoff) : sql`1=1`, eq(messages.isSidechain, false)))
    .groupBy(sql`substr(${messages.timestamp}, 1, 10)`)
    .orderBy(sql`substr(${messages.timestamp}, 1, 10)`)
    .all()
  const total = rows.reduce((s, r) => s + r.cost, 0)
  const avg = rows.length > 0 ? total / rows.length : 0
  return { rows, averageDaily: avg, projectedMonthly: avg * 30, totalInWindow: total, daysInWindow: rows.length }
}
