import { PageHeader } from '~/components/page-header'
import { PeriodFilter } from '~/components/period-filter'
import { KpiCard } from '~/components/kpi-card'
import { getOverview, getModelStats } from '~/lib/queries'
import { parsePeriod, periodLabel } from '~/lib/period'
import { getModelDisplayName, getModelPricing } from '~/lib/pricing'
import { formatCost, formatTokens, formatPercent } from '~/lib/format'

export const dynamic = 'force-dynamic'

export default async function CachePage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const { period: p } = await searchParams
  const { period, key } = parsePeriod(p)
  const overview = getOverview(period)
  const models = getModelStats(period)

  const stats = models.map((m) => {
    const p = getModelPricing(m.model)
    const tokensWithCache = m.inputTokens + m.cacheReadTokens + m.cacheCreationTokens
    const hitRate = tokensWithCache > 0 ? m.cacheReadTokens / tokensWithCache : 0
    const savings = (m.cacheReadTokens * (p.input - p.cacheRead)) / 1_000_000
    const overhead = (m.cacheCreationTokens * (p.cacheWrite1h - p.input)) / 1_000_000
    const net = savings - overhead
    const roi = m.cost > 0 ? net / m.cost : 0
    return { ...m, hitRate, savings, overhead, net, roi }
  })

  const totalSavings = stats.reduce((s, m) => s + m.savings, 0)
  const totalOverhead = stats.reduce((s, m) => s + m.overhead, 0)
  const netSavings = totalSavings - totalOverhead

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Cache Analysis"
        subtitle={`Cache efficiency · ${periodLabel(key)}`}
        actions={<PeriodFilter current={key} />}
      />

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Hit Rate" value={formatPercent(overview.cacheHitRate)} accent />
        <KpiCard label="Savings" value={formatCost(totalSavings)} sublabel="from cache reads" />
        <KpiCard label="Overhead" value={formatCost(totalOverhead)} sublabel="cache writes" />
        <KpiCard
          label="Net Savings"
          value={formatCost(netSavings)}
          sublabel={netSavings >= 0 ? 'positive ROI' : 'negative ROI'}
        />
      </section>

      <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2">
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-xl">Per-Model Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] border-b border-[var(--color-border)]">
                <th className="py-3 px-4 text-left font-medium">Model</th>
                <th className="py-3 px-4 text-right font-medium">Hit Rate</th>
                <th className="py-3 px-4 text-right font-medium">Cache Reads</th>
                <th className="py-3 px-4 text-right font-medium">Cache Writes</th>
                <th className="py-3 px-4 text-right font-medium">Savings</th>
                <th className="py-3 px-4 text-right font-medium">Overhead</th>
                <th className="py-3 px-4 text-right font-medium">Net</th>
                <th className="py-3 px-4 text-right font-medium">ROI</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.model} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="py-3 px-4 font-medium">{getModelDisplayName(s.model)}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 h-1.5 bg-[var(--color-secondary)] rounded overflow-hidden">
                        <div
                          className="h-full bg-[var(--color-terracotta)]"
                          style={{ width: `${s.hitRate * 100}%` }}
                        />
                      </div>
                      <span className="text-xs w-12">{formatPercent(s.hitRate)}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs">
                    {formatTokens(s.cacheReadTokens)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs">
                    {formatTokens(s.cacheCreationTokens)}
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-green-700 dark:text-green-500">
                    {formatCost(s.savings)}
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-[var(--color-muted-foreground)]">
                    {formatCost(s.overhead)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right text-xs font-medium ${
                      s.net >= 0 ? 'text-[var(--color-terracotta)]' : 'text-[var(--color-destructive)]'
                    }`}
                  >
                    {formatCost(s.net)}
                  </td>
                  <td className="py-3 px-4 text-right text-xs">{formatPercent(s.roi)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {stats.length === 0 && (
            <div className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">
              No cache data yet.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
