import { NextResponse } from 'next/server'
import { desc, sql } from 'drizzle-orm'
import { getDb } from '~/lib/db/client'
import { sessions, projects } from '~/lib/db/schema'
import { eq } from 'drizzle-orm'
import { formatCost } from '~/lib/format'

export const runtime = 'nodejs'

export async function GET() {
  const rows = getDb().select({
    id: sessions.id,
    title: sessions.title,
    slug: sessions.slug,
    projectName: projects.displayName,
    startedAt: sessions.startedAt,
    totalCost: sessions.totalCost,
  }).from(sessions)
    .innerJoin(projects, eq(sessions.projectId, projects.id))
    .orderBy(desc(sessions.startedAt))
    .limit(50)
    .all()

  const list = rows.map((r) => ({
    id: r.id,
    label: `${r.title ?? r.slug ?? r.id.slice(0, 8)} — ${r.projectName} (${formatCost(r.totalCost ?? 0)})`,
  }))

  return NextResponse.json({ sessions: list })
}
