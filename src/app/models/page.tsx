import { PageHeader } from '~/components/page-header'
import { PeriodFilter } from '~/components/period-filter'
import { CsvButton } from '~/components/csv-button'
import { KpiCard } from '~/components/kpi-card'
import { getModelStats, getOverview } from '~/lib/queries'
import { parsePeriod, periodLabel } from '~/lib/period'
import { getModelDisplayName, getModelPricing } from '~/lib/pricing'
import { formatCost, formatTokens, formatPercent } from '~/lib/format'

export const dynamic = 'force-dynamic'

export default async function ModelsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const { period: p } = await searchParams
  const { period, key } = parsePeriod(p)

  const overview = getOverview(period)
  const models = getModelStats(period)

  const totalCost = models.reduce((s, m) => s + m.cost, 0)
  const totalMessages = models.reduce((s, m) => s + m.messageCount, 0)

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Models"
        subtitle={`${models.length} model${models.length === 1 ? '' : 's'} · ${periodLabel(key)}`}
        actions={<><PeriodFilter current={key} /><CsvButton type="models" period={key} /></>}
      />

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Total Cost" value={formatCost(totalCost)} accent />
        <KpiCard label="Models Used" value={models.length.toString()} />
        <KpiCard label="Messages" value={totalMessages.toLocaleString()} />
        <KpiCard label="Cache Hit" value={formatPercent(overview.cacheHitRate)} />
      </section>

      <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] border-b border-[var(--color-border)]">
                <th className="py-3 px-4 text-left font-medium">Model</th>
                <th className="py-3 px-4 text-right font-medium">Input</th>
                <th className="py-3 px-4 text-right font-medium">Output</th>
                <th className="py-3 px-4 text-right font-medium">Cache R</th>
                <th className="py-3 px-4 text-right font-medium">Cache W</th>
                <th className="py-3 px-4 text-right font-medium">Messages</th>
                <th className="py-3 px-4 text-right font-medium">$/msg</th>
                <th className="py-3 px-4 text-right font-medium">Cost</th>
                <th className="py-3 px-4 text-right font-medium">Share</th>
              </tr>
            </thead>
            <tbody>
              {models.map((m) => {
                const share = totalCost > 0 ? m.cost / totalCost : 0
                const costPerMsg = m.messageCount > 0 ? m.cost / m.messageCount : 0
                const pricing = getModelPricing(m.model)
                return (
                  <tr key={m.model} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="py-3 px-4">
                      <p className="font-medium">{getModelDisplayName(m.model)}</p>
                      <p className="text-xs text-[var(--color-muted-foreground)]">
                        ${pricing.input}/{pricing.output} in/out
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs">
                      {formatTokens(m.inputTokens)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs">
                      {formatTokens(m.outputTokens)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[var(--color-muted-foreground)]">
                      {formatTokens(m.cacheReadTokens)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[var(--color-muted-foreground)]">
                      {formatTokens(m.cacheCreationTokens)}
                    </td>
                    <td className="py-3 px-4 text-right">{m.messageCount.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right text-xs text-[var(--color-muted-foreground)]">
                      {formatCost(costPerMsg)}
                    </td>
                    <td className="py-3 px-4 text-right text-[var(--color-terracotta)] font-medium">
                      {formatCost(m.cost)}
                    </td>
                    <td className="py-3 px-4 text-right text-xs">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-[var(--color-secondary)] rounded overflow-hidden">
                          <div
                            className="h-full bg-[var(--color-terracotta)]"
                            style={{ width: `${share * 100}%` }}
                          />
                        </div>
                        <span className="text-[var(--color-muted-foreground)] w-10 text-right">
                          {formatPercent(share)}
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {models.length === 0 && (
            <div className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">
              No model usage in this period.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
