'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw } from 'lucide-react'

export function SyncButton({ lastSyncAt }: { lastSyncAt: string | null }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  async function onClick() {
    setMessage(null)
    try {
      const res = await fetch('/api/sync', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error ?? 'Sync failed')
      setMessage(`+${data.messagesAdded} messages (${(data.durationMs / 1000).toFixed(1)}s)`)
      startTransition(() => router.refresh())
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  return (
    <div className="flex items-center gap-3">
      {message && <span className="text-xs text-[var(--color-muted-foreground)]">{message}</span>}
      {mounted && lastSyncAt && !message && (
        <span className="text-xs text-[var(--color-muted-foreground)]">
          Last sync: {new Date(lastSyncAt).toLocaleString()}
        </span>
      )}
      <button
        onClick={onClick}
        disabled={pending}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90 disabled:opacity-50 transition"
      >
        <RefreshCw size={14} className={pending ? 'animate-spin' : ''} />
        {pending ? 'Syncing…' : 'Sync'}
      </button>
    </div>
  )
}
