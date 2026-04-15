import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHeader } from '~/components/page-header'
import { PeriodFilter } from '~/components/period-filter'
import { KpiCard } from '~/components/kpi-card'
import { DailyChart } from '~/components/daily-chart'
import { DataTable, type Column } from '~/components/data-table'
import {
  getProjectById,
  getProjectDailyUsage,
  getSessionsList,
  getProjectsList,
} from '~/lib/queries'
import { parsePeriod, periodLabel } from '~/lib/period'
import { formatTokens, formatCost, formatRelativeTime } from '~/lib/format'

export const dynamic = 'force-dynamic'

type SessionRow = ReturnType<typeof getSessionsList>[number]

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ period?: string }>
}) {
  const { id: rawId } = await params
  const id = decodeURIComponent(rawId)
  const { period: p } = await searchParams
  const { period, key } = parsePeriod(p)

  const project = getProjectById(id)
  if (!project) notFound()

  const aggregate = getProjectsList(period).find((r) => r.id === id)
  const daily = getProjectDailyUsage(id, period)
  const sessions = getSessionsList({ days: period, projectId: id, limit: 100 })

  const totalCost = aggregate?.totalCost ?? 0
  const totalTokens =
    (aggregate?.totalInputTokens ?? 0) +
    (aggregate?.totalOutputTokens ?? 0) +
    (aggregate?.totalCacheCreationTokens ?? 0) +
    (aggregate?.totalCacheReadTokens ?? 0)

  const columns: Column<SessionRow>[] = [
    {
      header: 'Session',
      key: 'title',
      render: (r) => (
        <div>
          <p className="font-medium truncate max-w-[420px]">{r.title ?? r.slug ?? r.id.slice(0, 8)}</p>
          {r.entrypoint && (
            <p className="text-xs text-[var(--color-muted-foreground)]">{r.entrypoint}</p>
          )}
        </div>
      ),
    },
    {
      header: 'Messages',
      key: 'messages',
      align: 'right',
      render: (r) => (r.messageCount ?? 0).toLocaleString(),
    },
    {
      header: 'Cost',
      key: 'cost',
      align: 'right',
      render: (r) => (
        <span className="text-[var(--color-terracotta)]">{formatCost(r.totalCost ?? 0)}</span>
      ),
    },
    {
      header: 'Started',
      key: 'started',
      align: 'right',
      render: (r) =>
        r.startedAt ? (
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {formatRelativeTime(new Date(r.startedAt))}
          </span>
        ) : (
          '—'
        ),
    },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <Link
          href={`/projects${p ? `?period=${p}` : ''}`}
          className="text-xs text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
        >
          ← All projects
        </Link>
      </div>
      <PageHeader
        title={project.displayName}
        subtitle={project.cwd ?? `Project ID: ${project.id.slice(0, 16)}…`}
        actions={<PeriodFilter current={key} />}
      />

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Total Cost" value={formatCost(totalCost)} accent />
        <KpiCard label="Total Tokens" value={formatTokens(totalTokens)} />
        <KpiCard label="Sessions" value={(aggregate?.sessionCount ?? 0).toString()} />
        <KpiCard
          label="Messages"
          value={(aggregate?.messageCount ?? 0).toLocaleString()}
          sublabel={periodLabel(key)}
        />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-4">Daily Cost</h2>
        {daily.length > 0 ? (
          <DailyChart data={daily} />
        ) : (
          <div className="h-60 flex items-center justify-center text-sm text-[var(--color-muted-foreground)]">
            No activity in this period.
          </div>
        )}
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2">
        <div className="px-4 pt-4 pb-2 flex items-baseline justify-between">
          <h2 className="text-xl">Sessions</h2>
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {sessions.length} session{sessions.length === 1 ? '' : 's'}
          </span>
        </div>
        <DataTable
          rows={sessions}
          columns={columns}
          rowHref={(r) => `/sessions/${encodeURIComponent(r.id)}`}
          empty="No sessions in this period."
        />
      </section>
    </div>
  )
}
