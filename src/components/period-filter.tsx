'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'

const options = [
  { value: '30', label: '30d' },
  { value: '90', label: '90d' },
  { value: 'all', label: 'All time' },
]

export function PeriodFilter({ current }: { current: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  function set(v: string) {
    const next = new URLSearchParams(params)
    next.set('period', v)
    router.push(`${pathname}?${next.toString()}`)
  }

  return (
    <div className="inline-flex rounded-[var(--radius-md)] bg-[var(--color-secondary)] p-1">
      {options.map((o) => {
        const active = o.value === current
        return (
          <button
            key={o.value}
            onClick={() => set(o.value)}
            className={`px-3 py-1 text-xs rounded-[var(--radius-sm)] transition ${
              active
                ? 'bg-[var(--color-card)] text-[var(--color-foreground)] shadow-ring'
                : 'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
