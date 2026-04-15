import Link from 'next/link'
import { PageHeader } from '~/components/page-header'
import { PeriodFilter } from '~/components/period-filter'
import { DataTable, type Column } from '~/components/data-table'
import { getSessionsByTag } from '~/lib/queries'
import { parsePeriod, periodLabel } from '~/lib/period'
import { formatCost, formatTokens, formatRelativeTime } from '~/lib/format'

export const dynamic = 'force-dynamic'

type Row = ReturnType<typeof getSessionsByTag>[number]

export default async function TagDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ tag: string }>
  searchParams: Promise<{ period?: string }>
}) {
  const { tag: rawTag } = await params
  const tag = decodeURIComponent(rawTag)
  const { period: p } = await searchParams
  const { period, key } = parsePeriod(p)
  const sessions = getSessionsByTag(tag, period)

  const total = sessions.reduce((s, r) => s + (r.totalCost ?? 0), 0)

  const columns: Column<Row>[] = [
    {
      header: 'Session',
      key: 'title',
      render: (r) => (
        <div>
          <p className="font-medium truncate max-w-[420px]">
            {r.title ?? r.slug ?? r.id.slice(0, 8)}
          </p>
          <p className="text-xs text-[var(--color-muted-foreground)]">{r.projectName}</p>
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
      header: 'Tokens',
      key: 'tokens',
      align: 'right',
      render: (r) => formatTokens((r.totalInputTokens ?? 0) + (r.totalOutputTokens ?? 0)),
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
        r.startedAt ? formatRelativeTime(new Date(r.startedAt)) : '—',
    },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <Link
          href={`/tags${p ? `?period=${p}` : ''}`}
          className="text-xs text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
        >
          ← All tags
        </Link>
      </div>
      <PageHeader
        title={`#${tag}`}
        subtitle={`${sessions.length} session${sessions.length === 1 ? '' : 's'} · ${formatCost(total)} · ${periodLabel(key)}`}
        actions={<PeriodFilter current={key} />}
      />
      <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2">
        <DataTable
          rows={sessions}
          columns={columns}
          rowHref={(r) => `/sessions/${encodeURIComponent(r.id)}`}
          empty="No sessions tagged with this yet."
        />
      </div>
    </div>
  )
}
