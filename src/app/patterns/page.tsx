import Link from 'next/link'
import { PageHeader } from '~/components/page-header'
import { analyzePatterns, type SessionPattern, type PatternInsight } from '~/lib/pattern-analyzer'
import { formatCost, formatTokens, formatPercent } from '~/lib/format'
import { Lightbulb, CheckCircle2, AlertTriangle } from 'lucide-react'

export const dynamic = 'force-dynamic'

const insightIcons = {
  good: CheckCircle2,
  bad: AlertTriangle,
  tip: Lightbulb,
}
const insightColors = {
  good: '#5e8b5e',
  bad: '#d97757',
  tip: 'var(--color-terracotta)',
}

function PatternTable({ rows, label }: { rows: SessionPattern[]; label: string }) {
  if (rows.length === 0) return null
  return (
    <div>
      <h3 className="text-sm font-medium mb-2">{label}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-[10px] uppercase tracking-wide text-[var(--color-muted-foreground)] border-b border-[var(--color-border)]">
              <th className="py-2 px-3 text-left">Session</th>
              <th className="py-2 px-3 text-left">Model</th>
              <th className="py-2 px-3 text-right">Msgs</th>
              <th className="py-2 px-3 text-right">Cache Hit</th>
              <th className="py-2 px-3 text-right">Avg In</th>
              <th className="py-2 px-3 text-right">$/msg</th>
              <th className="py-2 px-3 text-right">Cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id + r.model} className="border-b border-[var(--color-border)] last:border-0">
                <td className="py-2 px-3">
                  <Link
                    href={`/sessions/${encodeURIComponent(r.id)}`}
                    className="hover:text-[var(--color-terracotta)] truncate max-w-[200px] block"
                  >
                    {r.title}
                  </Link>
                  <span className="text-[10px] text-[var(--color-muted-foreground)]">{r.projectName}</span>
                </td>
                <td className="py-2 px-3">{r.model}</td>
                <td className="py-2 px-3 text-right">{r.messageCount}</td>
                <td className="py-2 px-3 text-right">
                  <span
                    className={r.cacheHitRate >= 0.5 ? 'text-[#5e8b5e]' : r.cacheHitRate < 0.3 ? 'text-[#d97757]' : ''}
                  >
                    {formatPercent(r.cacheHitRate)}
                  </span>
                </td>
                <td className="py-2 px-3 text-right font-mono">{formatTokens(Math.round(r.avgInputPerMsg))}</td>
                <td className="py-2 px-3 text-right font-mono">{formatCost(r.costPerMsg)}</td>
                <td className="py-2 px-3 text-right text-[var(--color-terracotta)]">{formatCost(r.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default async function PatternsPage() {
  const { insights, highCache, lowCache, cheapest, expensive } = analyzePatterns()

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Prompt Patterns"
        subtitle="What makes some sessions cheap and others expensive — based on last 30 days"
      />

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <h2 className="text-xl mb-4">Key Findings</h2>
        {insights.length === 0 ? (
          <p className="text-sm text-[var(--color-muted-foreground)]">
            Not enough data yet — need at least a few sessions with 5+ messages.
          </p>
        ) : (
          <ul className="space-y-4">
            {insights.map((i, idx) => {
              const Icon = insightIcons[i.kind]
              return (
                <li key={idx} className="flex gap-3">
                  <Icon size={18} className="shrink-0 mt-0.5" style={{ color: insightColors[i.kind] }} />
                  <div>
                    <p className="text-sm font-medium">{i.title}</p>
                    <p className="text-xs text-[var(--color-muted-foreground)] mt-0.5">{i.detail}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6 space-y-4">
          <h2 className="text-xl">Best Cache</h2>
          <p className="text-xs text-[var(--color-muted-foreground)]">
            Sessions with highest cache reuse — study these for optimal prompting.
          </p>
          <PatternTable rows={highCache} label="Cache hit ≥ 50%" />
          {highCache.length === 0 && (
            <p className="text-xs text-[var(--color-muted-foreground)]">No sessions with ≥50% cache hit.</p>
          )}
        </section>

        <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6 space-y-4">
          <h2 className="text-xl">Worst Cache</h2>
          <p className="text-xs text-[var(--color-muted-foreground)]">
            Sessions with low cache reuse — likely short or varied prompts.
          </p>
          <PatternTable rows={lowCache} label="Cache hit < 30%" />
          {lowCache.length === 0 && (
            <p className="text-xs text-[var(--color-muted-foreground)]">No low-cache sessions.</p>
          )}
        </section>

        <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6 space-y-4">
          <h2 className="text-xl">Most Efficient</h2>
          <p className="text-xs text-[var(--color-muted-foreground)]">
            Lowest cost per message — the sessions to learn from.
          </p>
          <PatternTable rows={cheapest} label="Cheapest $/msg" />
        </section>

        <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6 space-y-4">
          <h2 className="text-xl">Most Expensive</h2>
          <p className="text-xs text-[var(--color-muted-foreground)]">
            Highest cost per message — consider model downgrades here.
          </p>
          <PatternTable rows={expensive} label="Priciest $/msg" />
        </section>
      </div>
    </div>
  )
}
