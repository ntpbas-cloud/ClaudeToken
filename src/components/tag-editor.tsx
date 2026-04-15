'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { X, Plus } from 'lucide-react'

const SUGGESTIONS = ['feature', 'bugfix', 'refactor', 'research', 'experiment', 'docs', 'review']

export function TagEditor({
  sessionId,
  initial,
  known,
}: {
  sessionId: string
  initial: string[]
  known: string[]
}) {
  const router = useRouter()
  const [tags, setTags] = useState<string[]>(initial)
  const [input, setInput] = useState('')
  const [, start] = useTransition()

  async function add(raw: string) {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, '-')
    if (!tag || tags.includes(tag)) return
    setTags((t) => [...t, tag].sort())
    setInput('')
    await fetch('/api/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, tag }),
    })
    start(() => router.refresh())
  }

  async function remove(tag: string) {
    setTags((t) => t.filter((x) => x !== tag))
    await fetch(`/api/tags?sessionId=${encodeURIComponent(sessionId)}&tag=${encodeURIComponent(tag)}`, {
      method: 'DELETE',
    })
    start(() => router.refresh())
  }

  const unusedSuggestions = [...SUGGESTIONS, ...known]
    .filter((s, i, a) => a.indexOf(s) === i)
    .filter((s) => !tags.includes(s))

  return (
    <div className="flex flex-wrap items-center gap-2">
      {tags.map((t) => (
        <span
          key={t}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-[var(--color-secondary)] text-[var(--color-charcoal)]"
        >
          {t}
          <button
            onClick={() => remove(t)}
            className="hover:text-[var(--color-destructive)]"
            aria-label={`Remove ${t}`}
          >
            <X size={11} />
          </button>
        </span>
      ))}
      <div className="relative group">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); add(input) }
          }}
          placeholder="Add tag…"
          className="px-2 py-0.5 text-xs rounded-full bg-[var(--color-background)] shadow-ring focus:outline-none focus:shadow-ring-hover w-28"
          list={`suggest-${sessionId}`}
        />
        <datalist id={`suggest-${sessionId}`}>
          {unusedSuggestions.map((s) => <option key={s} value={s} />)}
        </datalist>
      </div>
      {input && (
        <button
          onClick={() => add(input)}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-[var(--color-primary)] text-[var(--color-primary-foreground)]"
        >
          <Plus size={11} /> Add
        </button>
      )}
    </div>
  )
}
