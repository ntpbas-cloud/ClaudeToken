'use client'

import { useEffect, useState } from 'react'
import { PageHeader } from '~/components/page-header'
import { formatCost, formatTokens, formatPercent, formatDuration } from '~/lib/format'

interface SessionSummary {
  id: string
  title: string
  projectName: string
  startedAt: string | null
  messageCount: number
  totalCost: number
  totalInputTokens: number
  totalOutputTokens: number
  totalCacheCreationTokens: number
  totalCacheReadTokens: number
  avgCostPerMsg: number
  cacheHitRate: number
  topModel: string
  durationMs: number | null
}

export default function ComparePage() {
  const [ids, setIds] = useState<string[]>(['', '', ''])
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [recent, setRecent] = useState<Array<{ id: string; label: string }>>([])

  useEffect(() => {
    fetch('/api/compare/recent')
      .then((r) => r.json())
      .then((d) => setRecent(d.sessions ?? []))
      .catch(() => {})
  }, [])

  async function compare() {
    const validIds = ids.filter((id) => id.trim())
    if (validIds.length < 2) return
    setLoading(true)
    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: validIds }),
      })
      const data = await res.json()
      setSessions(data.sessions ?? [])
    } catch {
      setSessions([])
    }
    setLoading(false)
  }

  function setSlot(i: number, val: string) {
    setIds((prev) => { const n = [...prev]; n[i] = val; return n })
  }

  const metrics: Array<{
    label: string
    render: (s: SessionSummary) => string
    best: 'min' | 'max'
  }> = [
    { label: 'Total Cost', render: (s) => formatCost(s.totalCost), best: 'min' },
    { label: 'Messages', render: (s) => s.messageCount.toLocaleString(), best: 'max' },
    { label: 'Cost / Message', render: (s) => formatCost(s.avgCostPerMsg), best: 'min' },
    { label: 'Input Tokens', render: (s) => formatTokens(s.totalInputTokens), best: 'min' },
    { label: 'Output Tokens', render: (s) => formatTokens(s.totalOutputTokens), best: 'max' },
    { label: 'Cache Hit Rate', render: (s) => formatPercent(s.cacheHitRate), best: 'max' },
    { label: 'Cache Writes', render: (s) => formatTokens(s.totalCacheCreationTokens), best: 'min' },
    { label: 'Top Model', render: (s) => s.topModel, best: 'min' },
  ]

  function bestIdx(m: typeof metrics[number]): number {
    if (sessions.length === 0) return -1
    const vals = sessions.map((s) => {
      if (m.label === 'Total Cost') return s.totalCost
      if (m.label === 'Messages') return s.messageCount
      if (m.label === 'Cost / Message') return s.avgCostPerMsg
      if (m.label === 'Cache Hit Rate') return s.cacheHitRate
      if (m.label === 'Input Tokens') return s.totalInputTokens
      if (m.label === 'Output Tokens') return s.totalOutputTokens
      if (m.label === 'Cache Writes') return s.totalCacheCreationTokens
      return 0
    })
    if (m.best === 'min') return vals.indexOf(Math.min(...vals))
    return vals.indexOf(Math.max(...vals))
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageHeader
        title="Compare Sessions"
        subtitle="Select 2–3 sessions to compare metrics side by side"
      />

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {ids.map((id, i) => (
            <div key={i}>
              <label className="block text-xs text-[var(--color-muted-foreground)] mb-1">
                Session {i + 1}{i >= 2 ? ' (optional)' : ''}
              </label>
              <select
                value={id}
                onChange={(e) => setSlot(i, e.target.value)}
                className="w-full px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-background)] shadow-ring focus:outline-none focus:shadow-ring-hover"
              >
                <option value="">— select —</option>
                {recent.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <button
            onClick={compare}
            disabled={loading || ids.filter((i) => i.trim()).length < 2}
            className="px-4 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Loading…' : 'Compare'}
          </button>
        </div>
      </section>

      {sessions.length >= 2 && (
        <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] border-b border-[var(--color-border)]">
                <th className="py-3 px-4 text-left font-medium w-40">Metric</th>
                {sessions.map((s) => (
                  <th key={s.id} className="py-3 px-4 text-center font-medium">
                    <div className="truncate max-w-[200px]">{s.title || s.id.slice(0, 8)}</div>
                    <div className="text-[10px] font-normal text-[var(--color-muted-foreground)]">
                      {s.projectName}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map((m) => {
                const best = bestIdx(m)
                return (
                  <tr key={m.label} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="py-3 px-4 text-[var(--color-muted-foreground)] text-xs font-medium">
                      {m.label}
                    </td>
                    {sessions.map((s, i) => (
                      <td
                        key={s.id}
                        className={`py-3 px-4 text-center font-mono text-xs ${
                          i === best ? 'text-[var(--color-terracotta)] font-bold' : ''
                        }`}
                      >
                        {m.render(s)}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
