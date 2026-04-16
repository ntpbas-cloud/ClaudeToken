'use client'

import { useState } from 'react'

export function ApiKeySetting({ hasKey }: { hasKey: boolean }) {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState<string | null>(null)

  async function save() {
    if (!value.trim()) return
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'anthropicApiKey', value: value.trim() }),
    })
    if (res.ok) {
      setStatus('Saved')
      setValue('')
    } else {
      setStatus('Failed')
    }
    setTimeout(() => setStatus(null), 2000)
  }

  return (
    <div>
      <label className="block text-xs text-[var(--color-muted-foreground)] mb-1">
        Anthropic API Key {hasKey && <span className="text-[#5e8b5e]">(set ✓)</span>}
      </label>
      <div className="flex gap-3">
        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={hasKey ? '••••••••••••• (change)' : 'sk-ant-...'}
          className="flex-1 px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-background)] shadow-ring focus:outline-none focus:shadow-ring-hover font-mono"
        />
        <button
          onClick={save}
          className="px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90"
        >
          Save
        </button>
        {status && <span className="text-xs text-[var(--color-muted-foreground)] self-center">{status}</span>}
      </div>
      <p className="text-xs text-[var(--color-muted-foreground)] mt-1">
        Used for AI Monthly Review (Haiku — ~$0.001/review). Stored locally in SQLite only.
      </p>
    </div>
  )
}
