import { PageHeader } from '~/components/page-header'
import { KpiCard } from '~/components/kpi-card'
import { DailyChart } from '~/components/daily-chart'
import { getForecast, getModelStats } from '~/lib/queries'
import { formatCost } from '~/lib/format'
import { getModelDisplayName, getModelPricing } from '~/lib/pricing'

export const dynamic = 'force-dynamic'

export default async function ForecastPage() {
  const f = getForecast(30)
  const models = getModelStats(30)

  const simulations = [
    { id: 'current', label: 'Current mix' },
    { id: 'haiku', label: 'All Haiku 4.5' },
    { id: 'sonnet', label: 'All Sonnet 4.6' },
    { id: 'opus', label: 'All Opus 4.6' },
  ]

  const totals = models.reduce(
    (acc, m) => {
      acc.input += m.inputTokens
      acc.output += m.outputTokens
      acc.cacheRead += m.cacheReadTokens
      acc.cacheCreation += m.cacheCreationTokens
      acc.messages += m.messageCount
      return acc
    },
    { input: 0, output: 0, cacheRead: 0, cacheCreation: 0, messages: 0 },
  )

  function simulate(target: 'haiku-4.5' | 'sonnet-4.6' | 'opus-4.6') {
    const p = getModelPricing(`claude-${target.replace('.', '-')}`)
    return (
      (totals.input * p.input +
        totals.output * p.output +
        totals.cacheRead * p.cacheRead +
        totals.cacheCreation * p.cacheWrite1h) /
      1_000_000
    )
  }

  const simValues: Record<string, number> = {
    current: f.totalInWindow,
    haiku: simulate('haiku-4.5'),
    sonnet: simulate('sonnet-4.6'),
    opus: simulate('opus-4.6'),
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Forecast"
        subtitle="Based on the last 30 days of activity"
      />

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="30d Total"
          value={formatCost(f.totalInWindow)}
          sublabel={`${f.daysInWindow} active day${f.daysInWindow === 1 ? '' : 's'}`}
          accent
        />
        <KpiCard label="Daily Average" value={formatCost(f.averageDaily)} />
        <KpiCard label="Monthly Projection" value={formatCost(f.projectedMonthly)} />
        <KpiCard label="Annual Projection" value={formatCost(f.averageDaily * 365)} />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-4">Daily Trend</h2>
        {f.rows.length > 0 ? (
          <DailyChart
            data={f.rows.map((r) => ({
              date: r.date,
              cost: r.cost,
              inputTokens: 0,
              outputTokens: 0,
              cacheCreationTokens: 0,
              cacheReadTokens: 0,
            }))}
          />
        ) : (
          <div className="h-60 flex items-center justify-center text-sm text-[var(--color-muted-foreground)]">
            No data in last 30 days.
          </div>
        )}
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-1">What-if Simulator</h2>
        <p className="text-sm text-[var(--color-muted-foreground)] mb-4">
          Cost over the last 30 days if all traffic used a single model instead of your current mix.
        </p>
        <ul className="space-y-3">
          {simulations.map((s) => {
            const cost = simValues[s.id]
            const delta = cost - f.totalInWindow
            const max = Math.max(...Object.values(simValues))
            const width = max > 0 ? (cost / max) * 100 : 0
            return (
              <li key={s.id} className="flex items-center gap-3">
                <span className="w-40 text-sm">{s.label}</span>
                <div className="flex-1 h-2 bg-[var(--color-secondary)] rounded overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-terracotta)]"
                    style={{ width: `${width}%` }}
                  />
                </div>
                <span className="w-24 text-right font-medium">{formatCost(cost)}</span>
                {s.id !== 'current' && (
                  <span
                    className={`w-24 text-right text-xs ${
                      delta < 0
                        ? 'text-green-700 dark:text-green-500'
                        : 'text-[var(--color-muted-foreground)]'
                    }`}
                  >
                    {delta >= 0 ? '+' : ''}
                    {formatCost(delta)}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-4">Current Mix</h2>
        <ul className="space-y-2">
          {models.map((m) => (
            <li key={m.model} className="flex items-center justify-between text-sm">
              <span>{getModelDisplayName(m.model)}</span>
              <span className="text-[var(--color-muted-foreground)]">
                {m.messageCount} msgs · {formatCost(m.cost)}
              </span>
            </li>
          ))}
          {models.length === 0 && (
            <p className="text-sm text-[var(--color-muted-foreground)]">No model usage yet.</p>
          )}
        </ul>
      </section>
    </div>
  )
}
