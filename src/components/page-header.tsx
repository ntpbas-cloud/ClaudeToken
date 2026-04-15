import type { ReactNode } from 'react'

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <header className="flex items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl text-[var(--color-foreground)]">{title}</h1>
        {subtitle && (
          <p className="text-sm text-[var(--color-muted-foreground)] mt-1">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-3 flex-shrink-0">{actions}</div>}
    </header>
  )
}
