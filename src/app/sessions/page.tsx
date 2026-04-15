import { PageHeader } from '~/components/page-header'
import { PeriodFilter } from '~/components/period-filter'
import { SearchInput } from '~/components/search-input'
import { CsvButton } from '~/components/csv-button'
import { DataTable, type Column } from '~/components/data-table'
import { getSessionsList } from '~/lib/queries'
import { parsePeriod, periodLabel } from '~/lib/period'
import { formatCost, formatTokens, formatRelativeTime } from '~/lib/format'

export const dynamic = 'force-dynamic'

type Row = ReturnType<typeof getSessionsList>[number]

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; q?: string }>
}) {
  const { period: p, q } = await searchParams
  const { period, key } = parsePeriod(p)
  const rows = getSessionsList({ days: period, search: q, limit: 200 })

  const columns: Column<Row>[] = [
    {
      header: 'Session',
      key: 'title',
      render: (r) => (
        <div>
          <p className="font-medium truncate max-w-[420px]">
            {r.title ?? r.slug ?? r.id.slice(0, 8)}
          </p>
          <p className="text-xs text-[var(--color-muted-foreground)]">
            {r.projectName}
            {r.entrypoint && <span> · {r.entrypoint}</span>}
          </p>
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
      <PageHeader
        title="Sessions"
        subtitle={`${rows.length} session${rows.length === 1 ? '' : 's'} · ${periodLabel(key)}`}
        actions={
          <>
            <SearchInput placeholder="Search sessions…" />
            <PeriodFilter current={key} />
            <CsvButton type="sessions" period={key} />
          </>
        }
      />
      <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2">
        <DataTable
          rows={rows}
          columns={columns}
          rowHref={(r) => `/sessions/${encodeURIComponent(r.id)}`}
          empty="No sessions found."
        />
      </div>
    </div>
  )
}
