'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

export function BudgetSetting({ initial }: { initial: string | null }) {
  const router = useRouter()
  const [value, setValue] = useState(initial ?? '')
  const [saved, setSaved] = useState<string | null>(null)
  const [pending, start] = useTransition()

  async function save() {
    const num = value.trim() === '' ? '' : String(Number(value))
    if (value.trim() !== '' && !Number.isFinite(Number(value))) {
      setSaved('Invalid number')
      return
    }
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'monthlyBudget', value: num }),
    })
    if (!res.ok) {
      setSaved('Save failed')
      return
    }
    setSaved('Saved')
    setTimeout(() => setSaved(null), 2000)
    start(() => router.refresh())
  }

  return (
    <div className="flex items-end gap-3">
      <div className="flex-1">
        <label className="block text-xs text-[var(--color-muted-foreground)] mb-1">
          Monthly Budget (USD)
        </label>
        <input
          type="number"
          min={0}
          step={10}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 100"
          className="w-full px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-background)] shadow-ring focus:outline-none focus:shadow-ring-hover"
        />
      </div>
      <button
        onClick={save}
        disabled={pending}
        className="px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90 disabled:opacity-50"
      >
        {pending ? 'Saving…' : 'Save'}
      </button>
      {saved && <span className="text-xs text-[var(--color-muted-foreground)]">{saved}</span>}
    </div>
  )
}
