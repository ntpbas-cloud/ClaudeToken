import { KpiCard } from '~/components/kpi-card'
import { DailyChart } from '~/components/daily-chart'
import { SyncButton } from '~/components/sync-button'
import { PeriodFilter } from '~/components/period-filter'
import { ExportButton } from '~/components/export-button'
import { BudgetBar } from '~/components/budget-bar'
import { InsightsPanel } from '~/components/insights-panel'
import { AiSummaryPanel } from '~/components/ai-summary-panel'
import { generateInsights } from '~/lib/insights'
import { getLastAiSummary } from '~/lib/ai-summary'
import {
  getOverview,
  getDailyUsage,
  getModelStats,
  getTopProjects,
  getLastSyncAt,
  getSetting,
  getCurrentMonthSpend,
} from '~/lib/queries'
import { parsePeriod } from '~/lib/period'
import { formatTokens, formatCost, formatPercent } from '~/lib/format'
import { getModelDisplayName } from '~/lib/pricing'

export const dynamic = 'force-dynamic'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const { period: p } = await searchParams
  const { period, key } = parsePeriod(p)

  const overview = getOverview(period)
  const daily = getDailyUsage(period)
  const models = getModelStats(period)
  const topProjects = getTopProjects(period)
  const lastSync = getLastSyncAt()
  const budgetRaw = getSetting('monthlyBudget')
  const budget = budgetRaw && budgetRaw !== '' ? Number(budgetRaw) : null
  const monthSpend = getCurrentMonthSpend()
  const insights = generateInsights()
  const aiSummary = getLastAiSummary()
  const hasApiKey = !!getSetting('anthropicApiKey')

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl text-[var(--color-foreground)]">Overview</h1>
          <p className="text-sm text-[var(--color-muted-foreground)] mt-1">
            Your Claude Code usage at a glance
          </p>
        </div>
        <div className="flex items-center gap-3">
          <PeriodFilter current={key} />
          <ExportButton period={key} />
          <SyncButton lastSyncAt={lastSync} />
        </div>
      </header>

      <BudgetBar spend={monthSpend.cost} budget={budget} />

      <InsightsPanel insights={insights} />

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Total Cost" value={formatCost(overview.totalCost)} accent />
        <KpiCard label="Total Tokens" value={formatTokens(overview.totalTokens)} />
        <KpiCard label="Messages" value={overview.messageCount.toLocaleString()} />
        <KpiCard
          label="Cache Hit"
          value={formatPercent(overview.cacheHitRate)}
          sublabel={`${formatTokens(overview.totalCacheReadTokens)} cache reads`}
        />
      </section>

      <section className="grid grid-cols-4 gap-4">
        <KpiCard label="Input" value={formatTokens(overview.totalInputTokens)} />
        <KpiCard label="Output" value={formatTokens(overview.totalOutputTokens)} />
        <KpiCard label="Projects" value={overview.activeProjects.toString()} />
        <KpiCard label="Sessions" value={overview.activeSessions.toString()} />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-xl">Daily Cost</h2>
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {daily.length} day{daily.length === 1 ? '' : 's'} of activity
          </span>
        </div>
        {daily.length > 0 ? (
          <DailyChart data={daily} />
        ) : (
          <div className="h-60 flex items-center justify-center text-sm text-[var(--color-muted-foreground)]">
            No data yet. Click <span className="mx-1 font-medium">Sync</span> to load your Claude Code logs.
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
          <h2 className="text-xl mb-4">Models</h2>
          {models.length === 0 && (
            <p className="text-sm text-[var(--color-muted-foreground)]">No model usage yet.</p>
          )}
          <ul className="space-y-3">
            {models.map((m) => {
              const total = m.inputTokens + m.outputTokens + m.cacheCreationTokens + m.cacheReadTokens
              return (
                <li key={m.model} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{getModelDisplayName(m.model)}</p>
                    <p className="text-xs text-[var(--color-muted-foreground)]">
                      {formatTokens(total)} tokens · {m.messageCount} msgs
                    </p>
                  </div>
                  <span className="text-[var(--color-terracotta)] font-medium">{formatCost(m.cost)}</span>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
          <h2 className="text-xl mb-4">Top Projects</h2>
          {topProjects.length === 0 && (
            <p className="text-sm text-[var(--color-muted-foreground)]">No projects yet.</p>
          )}
          <ul className="space-y-3">
            {topProjects.map((p) => (
              <li key={p.displayName} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium truncate max-w-[260px]">{p.displayName}</p>
                  <p className="text-xs text-[var(--color-muted-foreground)]">
                    {p.sessionCount} sessions
                    {p.lastActiveAt && ` · ${new Date(p.lastActiveAt).toLocaleDateString()}`}
                  </p>
                </div>
                <span className="text-[var(--color-terracotta)] font-medium">{formatCost(p.cost)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <AiSummaryPanel
        lastSummary={aiSummary.text}
        lastSummaryAt={aiSummary.at}
        hasApiKey={hasApiKey}
      />
    </div>
  )
}
