'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  initialUrl: string | null
  initialEnabled: boolean
  initialHour: number
}

export function WebhookSetting({ initialUrl, initialEnabled, initialHour }: Props) {
  const router = useRouter()
  const [url, setUrl] = useState(initialUrl ?? '')
  const [enabled, setEnabled] = useState(initialEnabled)
  const [hour, setHour] = useState(initialHour)
  const [status, setStatus] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)
  const [, start] = useTransition()

  async function saveKV(key: string, value: string) {
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value }),
    })
  }

  async function save() {
    await Promise.all([
      saveKV('webhookUrl', url.trim()),
      saveKV('notifyEnabled', enabled ? '1' : '0'),
      saveKV('notifyHour', String(hour)),
    ])
    setStatus('Saved')
    setTimeout(() => setStatus(null), 2000)
    start(() => router.refresh())
  }

  async function test() {
    if (!url.trim()) { setStatus('Enter a webhook URL first'); return }
    await saveKV('webhookUrl', url.trim())
    setTesting(true)
    setStatus(null)
    const res = await fetch('/api/notify', { method: 'POST' })
    const data = await res.json()
    setTesting(false)
    setStatus(res.ok && data.ok ? 'Test sent ✓' : `Failed (status ${data.status ?? '—'})`)
    setTimeout(() => setStatus(null), 4000)
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-[var(--color-muted-foreground)] mb-1">
          Webhook URL (Slack / Discord / generic)
        </label>
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://hooks.slack.com/services/..."
          className="w-full px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-background)] shadow-ring focus:outline-none focus:shadow-ring-hover font-mono"
        />
        <p className="text-xs text-[var(--color-muted-foreground)] mt-1">
          Sends JSON with <code className="font-mono">text</code> + <code className="font-mono">content</code> fields (compatible with Slack and Discord).
        </p>
      </div>

      <div className="flex items-center gap-4">
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          Enable daily summary
        </label>
        <label className="inline-flex items-center gap-2 text-sm">
          Send at
          <select
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
            className="px-2 py-1 text-sm rounded-[var(--radius-md)] bg-[var(--color-background)] shadow-ring"
          >
            {Array.from({ length: 24 }).map((_, h) => (
              <option key={h} value={h}>{h.toString().padStart(2, '0')}:00</option>
            ))}
          </select>
          (local time)
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={save}
          className="px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90"
        >
          Save
        </button>
        <button
          onClick={test}
          disabled={testing}
          className="px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-card)] shadow-ring hover:shadow-ring-hover disabled:opacity-50"
        >
          {testing ? 'Sending…' : 'Send test now'}
        </button>
        {status && <span className="text-xs text-[var(--color-muted-foreground)]">{status}</span>}
      </div>
    </div>
  )
}
