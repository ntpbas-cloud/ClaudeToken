import { PageHeader } from '~/components/page-header'
import { PeriodFilter } from '~/components/period-filter'
import { Heatmap } from '~/components/heatmap'
import { getHourlyHeatmap, getEntrypointStats } from '~/lib/queries'
import { parsePeriod, periodLabel } from '~/lib/period'
import { formatCost } from '~/lib/format'

export const dynamic = 'force-dynamic'

export default async function HeatmapPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const { period: p } = await searchParams
  const { period, key } = parsePeriod(p)
  const data = getHourlyHeatmap(period)
  const entrypoints = getEntrypointStats(period)

  const totalEntryCost = entrypoints.reduce((s, e) => s + e.totalCost, 0)

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Heatmap"
        subtitle={`When you use Claude · ${periodLabel(key)}`}
        actions={<PeriodFilter current={key} />}
      />

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-xl">Cost by Hour</h2>
          <span className="text-xs text-[var(--color-muted-foreground)]">
            Darker = higher cost
          </span>
        </div>
        <Heatmap data={data} metric="cost" />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-4">Message Volume</h2>
        <Heatmap data={data} metric="messages" />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-4">Entry Points</h2>
        {entrypoints.length === 0 && (
          <p className="text-sm text-[var(--color-muted-foreground)]">No data yet.</p>
        )}
        <ul className="space-y-3">
          {entrypoints.map((e) => {
            const share = totalEntryCost > 0 ? e.totalCost / totalEntryCost : 0
            return (
              <li key={e.entrypoint ?? 'unknown'} className="flex items-center gap-3">
                <span className="flex-1 text-sm">{e.entrypoint ?? 'unknown'}</span>
                <span className="text-xs text-[var(--color-muted-foreground)] w-32 text-right">
                  {e.sessionCount.toLocaleString()} sessions
                </span>
                <div className="w-32 h-1.5 bg-[var(--color-secondary)] rounded overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-terracotta)]"
                    style={{ width: `${share * 100}%` }}
                  />
                </div>
                <span className="text-[var(--color-terracotta)] font-medium w-20 text-right">
                  {formatCost(e.totalCost)}
                </span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
