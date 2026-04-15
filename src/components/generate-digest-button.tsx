'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { FilePlus2 } from 'lucide-react'

export function GenerateDigestButton() {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [status, setStatus] = useState<string | null>(null)

  async function run() {
    setStatus(null)
    const res = await fetch('/api/digest', { method: 'POST' })
    const data = await res.json()
    if (res.ok) {
      setStatus(`Generated ${data.week}`)
      start(() => router.refresh())
    } else {
      setStatus('Failed')
    }
    setTimeout(() => setStatus(null), 3000)
  }

  return (
    <div className="flex items-center gap-3">
      {status && <span className="text-xs text-[var(--color-muted-foreground)]">{status}</span>}
      <button
        onClick={run}
        disabled={pending}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90 disabled:opacity-50"
      >
        <FilePlus2 size={14} />
        {pending ? 'Generating…' : 'Generate now'}
      </button>
    </div>
  )
}
