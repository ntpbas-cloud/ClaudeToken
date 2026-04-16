'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles } from 'lucide-react'

export function AiSummaryPanel({
  lastSummary,
  lastSummaryAt,
  hasApiKey,
}: {
  lastSummary: string | null
  lastSummaryAt: string | null
  hasApiKey: boolean
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(lastSummary)
  const [error, setError] = useState<string | null>(null)
  const [, start] = useTransition()

  async function generate() {
    setLoading(true)
    setError(null)
    const res = await fetch('/api/ai-summary', { method: 'POST' })
    const data = await res.json()
    setLoading(false)
    if (data.error) {
      setError(data.error)
    } else {
      setResult(data.response)
      start(() => router.refresh())
    }
  }

  return (
    <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
      <div className="flex items-baseline justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-[var(--color-terracotta)]" />
          <h2 className="text-xl">AI Monthly Review</h2>
        </div>
        <div className="flex items-center gap-3">
          {lastSummaryAt && (
            <span className="text-xs text-[var(--color-muted-foreground)]">
              {new Date(lastSummaryAt).toLocaleDateString()}
            </span>
          )}
          {hasApiKey ? (
            <button
              onClick={generate}
              disabled={loading}
              className="px-3 py-1 text-xs rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Generating…' : 'Generate'}
            </button>
          ) : (
            <span className="text-xs text-[var(--color-muted-foreground)]">
              Set API key in <a href="/settings" className="underline">Settings</a>
            </span>
          )}
        </div>
      </div>

      {error && (
        <p className="text-xs text-[var(--color-destructive)] mb-3">{error}</p>
      )}

      {result ? (
        <div className="text-sm leading-relaxed whitespace-pre-wrap">{result}</div>
      ) : (
        <p className="text-sm text-[var(--color-muted-foreground)]">
          {hasApiKey
            ? 'Click "Generate" to create an AI-powered review of your last 30 days. Uses Claude Haiku (~$0.001).'
            : 'Add your Anthropic API key in Settings to enable AI-powered monthly reviews.'}
        </p>
      )}
    </section>
  )
}
