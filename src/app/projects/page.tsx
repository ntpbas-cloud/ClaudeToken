import Link from 'next/link'
import { PageHeader } from '~/components/page-header'
import { PeriodFilter } from '~/components/period-filter'
import { SearchInput } from '~/components/search-input'
import { CsvButton } from '~/components/csv-button'
import { DataTable, type Column } from '~/components/data-table'
import { getProjectsList } from '~/lib/queries'
import { parsePeriod, periodLabel } from '~/lib/period'
import { formatTokens, formatCost, formatRelativeTime } from '~/lib/format'

export const dynamic = 'force-dynamic'

type Row = ReturnType<typeof getProjectsList>[number]

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; q?: string }>
}) {
  const { period: p, q } = await searchParams
  const { period, key } = parsePeriod(p)
  const rows = getProjectsList(period, q)

  const columns: Column<Row>[] = [
    {
      header: 'Project',
      key: 'name',
      render: (r) => (
        <div>
          <p className="font-medium truncate max-w-[360px]">{r.displayName}</p>
          {r.cwd && (
            <p className="text-xs text-[var(--color-muted-foreground)] truncate max-w-[360px]">{r.cwd}</p>
          )}
        </div>
      ),
    },
    {
      header: 'Sessions',
      key: 'sessions',
      align: 'right',
      render: (r) => r.sessionCount.toLocaleString(),
    },
    {
      header: 'Messages',
      key: 'messages',
      align: 'right',
      render: (r) => r.messageCount.toLocaleString(),
    },
    {
      header: 'Tokens',
      key: 'tokens',
      align: 'right',
      render: (r) =>
        formatTokens(
          r.totalInputTokens + r.totalOutputTokens + r.totalCacheCreationTokens + r.totalCacheReadTokens,
        ),
    },
    {
      header: 'Cost',
      key: 'cost',
      align: 'right',
      render: (r) => (
        <span className="text-[var(--color-terracotta)] font-medium">{formatCost(r.totalCost)}</span>
      ),
    },
    {
      header: 'Last active',
      key: 'active',
      align: 'right',
      render: (r) =>
        r.lastActiveAt ? (
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {formatRelativeTime(new Date(r.lastActiveAt))}
          </span>
        ) : (
          <span className="text-xs text-[var(--color-muted-foreground)]">—</span>
        ),
    },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Projects"
        subtitle={`${rows.length} project${rows.length === 1 ? '' : 's'} · ${periodLabel(key)}`}
        actions={
          <>
            <SearchInput placeholder="Search projects…" />
            <PeriodFilter current={key} />
            <CsvButton type="projects" period={key} />
          </>
        }
      />
      <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2">
        <DataTable
          rows={rows}
          columns={columns}
          rowHref={(r) =>
            `/projects/${encodeURIComponent(r.id)}${p ? `?period=${p}` : ''}`
          }
          empty={<>No projects found. Run <Link href="/" className="underline">Sync</Link> to load data.</>}
        />
      </div>
    </div>
  )
}
