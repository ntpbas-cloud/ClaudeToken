import { PageHeader } from '~/components/page-header'
import { BudgetSetting } from '~/components/budget-setting'
import { WebhookSetting } from '~/components/webhook-setting'
import { ApiKeySetting } from '~/components/api-key-setting'
import { PRICING, PRICING_LAST_VERIFIED } from '~/lib/pricing'
import { getLastSyncAt, getSetting } from '~/lib/queries'
import { getClaudeProjectsDir } from '~/lib/claude-logs/paths'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const lastSync = getLastSyncAt()
  const logsDir = getClaudeProjectsDir()
  const budget = getSetting('monthlyBudget')
  const hasApiKey = !!getSetting('anthropicApiKey')
  const webhookUrl = getSetting('webhookUrl')
  const notifyEnabled = getSetting('notifyEnabled') === '1'
  const notifyHour = Number(getSetting('notifyHour') ?? '9')

  const families = Object.entries(PRICING).map(([family, p]) => ({ family, ...p }))

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader title="Settings" subtitle="Configuration and reference data" />

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-1">Budget</h2>
        <p className="text-sm text-[var(--color-muted-foreground)] mb-4">
          Set a monthly cap. A progress bar on Overview tracks how close you are.
        </p>
        <BudgetSetting initial={budget} />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-1">AI Summary</h2>
        <p className="text-sm text-[var(--color-muted-foreground)] mb-4">
          Powers the AI Monthly Review on the Overview page. Uses Haiku (~$0.001 per review).
        </p>
        <ApiKeySetting hasKey={hasApiKey} />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-1">Notifications</h2>
        <p className="text-sm text-[var(--color-muted-foreground)] mb-4">
          Send a daily summary to a webhook (Slack, Discord, or any service accepting JSON).
        </p>
        <WebhookSetting
          initialUrl={webhookUrl}
          initialEnabled={notifyEnabled}
          initialHour={notifyHour}
        />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-4">Data Source</h2>
        <dl className="text-sm space-y-2">
          <div className="flex justify-between">
            <dt className="text-[var(--color-muted-foreground)]">Logs directory</dt>
            <dd className="font-mono text-xs">{logsDir}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--color-muted-foreground)]">Last sync</dt>
            <dd>{lastSync ? new Date(lastSync).toLocaleString() : 'Never'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--color-muted-foreground)]">Database</dt>
            <dd className="font-mono text-xs">data/cache.db</dd>
          </div>
        </dl>
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-xl">Pricing</h2>
          <span className="text-xs text-[var(--color-muted-foreground)]">
            Verified {PRICING_LAST_VERIFIED}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] border-b border-[var(--color-border)]">
                <th className="py-2 px-3 text-left font-medium">Model</th>
                <th className="py-2 px-3 text-right font-medium">Input</th>
                <th className="py-2 px-3 text-right font-medium">Output</th>
                <th className="py-2 px-3 text-right font-medium">Cache W 5m</th>
                <th className="py-2 px-3 text-right font-medium">Cache W 1h</th>
                <th className="py-2 px-3 text-right font-medium">Cache R</th>
              </tr>
            </thead>
            <tbody>
              {families.map((p) => (
                <tr key={p.family} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="py-2 px-3 font-medium">{p.family}</td>
                  <td className="py-2 px-3 text-right font-mono text-xs">${p.input.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-xs">${p.output.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-xs">${p.cacheWrite5m.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-xs">${p.cacheWrite1h.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-xs">${p.cacheRead.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[var(--color-muted-foreground)] mt-3">
          Prices in USD per 1M tokens. To edit, update <code className="font-mono">src/lib/pricing.ts</code>.
        </p>
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-2">About</h2>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Local dashboard for Claude Code token usage. Reads{' '}
          <code className="font-mono">.jsonl</code> logs from{' '}
          <code className="font-mono">~/.claude/projects/</code>, stores aggregates in local SQLite, no
          network calls outside localhost.
        </p>
      </section>
    </div>
  )
}
