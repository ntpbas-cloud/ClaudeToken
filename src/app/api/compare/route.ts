import { NextResponse, type NextRequest } from 'next/server'
import { eq, sql, desc } from 'drizzle-orm'
import { getDb } from '~/lib/db/client'
import { sessions, projects, messages } from '~/lib/db/schema'
import { getModelDisplayName } from '~/lib/pricing'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const ids: string[] = body?.ids ?? []
  if (ids.length < 2 || ids.length > 3) {
    return NextResponse.json({ error: '2–3 session IDs required' }, { status: 400 })
  }

  const db = getDb()
  const results = []

  for (const id of ids) {
    const session = db.select({
      id: sessions.id,
      title: sessions.title,
      slug: sessions.slug,
      projectName: projects.displayName,
      startedAt: sessions.startedAt,
      messageCount: sessions.messageCount,
      totalCost: sessions.totalCost,
      totalInputTokens: sessions.totalInputTokens,
      totalOutputTokens: sessions.totalOutputTokens,
      totalCacheCreationTokens: sessions.totalCacheCreationTokens,
      totalCacheReadTokens: sessions.totalCacheReadTokens,
    }).from(sessions)
      .innerJoin(projects, eq(sessions.projectId, projects.id))
      .where(eq(sessions.id, id))
      .get()

    if (!session) continue

    const topModel = db.select({
      model: messages.model,
      count: sql<number>`count(*)`,
    }).from(messages)
      .where(eq(messages.sessionId, id))
      .groupBy(messages.model)
      .orderBy(desc(sql`count(*)`))
      .limit(1)
      .get()

    const durRow = db.select({
      total: sql<number>`coalesce(sum(${messages.durationMs}), 0)`,
    }).from(messages)
      .where(eq(messages.sessionId, id))
      .get()

    const cost = session.totalCost ?? 0
    const msgs = session.messageCount ?? 0
    const inp = session.totalInputTokens ?? 0
    const cacheR = session.totalCacheReadTokens ?? 0
    const cacheW = session.totalCacheCreationTokens ?? 0
    const withCache = inp + cacheR + cacheW

    results.push({
      id: session.id,
      title: session.title ?? session.slug ?? session.id.slice(0, 8),
      projectName: session.projectName,
      startedAt: session.startedAt,
      messageCount: msgs,
      totalCost: cost,
      totalInputTokens: inp,
      totalOutputTokens: session.totalOutputTokens ?? 0,
      totalCacheCreationTokens: cacheW,
      totalCacheReadTokens: cacheR,
      avgCostPerMsg: msgs > 0 ? cost / msgs : 0,
      cacheHitRate: withCache > 0 ? cacheR / withCache : 0,
      topModel: topModel ? getModelDisplayName(topModel.model) : 'unknown',
      durationMs: durRow?.total ?? null,
    })
  }

  return NextResponse.json({ sessions: results })
}
