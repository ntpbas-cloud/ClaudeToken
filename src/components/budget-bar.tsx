import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { formatCost } from '~/lib/format'

export function BudgetBar({
  spend,
  budget,
}: {
  spend: number
  budget: number | null
}) {
  if (!budget || budget <= 0) {
    return (
      <Link
        href="/settings"
        className="block text-xs text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] py-2 px-4 border border-dashed border-[var(--color-border)] rounded-[var(--radius-md)] text-center"
      >
        Set a monthly budget in Settings to track progress →
      </Link>
    )
  }
  const ratio = Math.min(spend / budget, 1.2)
  const over = spend > budget
  const near = !over && ratio > 0.8
  const barColor = over ? 'var(--color-destructive)' : near ? '#d97757' : 'var(--color-terracotta)'

  return (
    <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-4">
      <div className="flex items-baseline justify-between mb-2">
        <div className="flex items-center gap-2">
          {(over || near) && (
            <AlertTriangle
              size={14}
              className={over ? 'text-[var(--color-destructive)]' : 'text-[#d97757]'}
            />
          )}
          <span className="text-sm font-medium">Monthly Budget</span>
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {formatCost(spend)} / {formatCost(budget)}
          </span>
        </div>
        <span
          className="text-sm font-medium"
          style={{ color: barColor, fontFamily: 'Georgia, serif' }}
        >
          {((spend / budget) * 100).toFixed(0)}%
        </span>
      </div>
      <div className="h-2 bg-[var(--color-secondary)] rounded-full overflow-hidden">
        <div
          className="h-full transition-all"
          style={{ width: `${Math.min(ratio * 100, 100)}%`, background: barColor }}
        />
      </div>
      {over && (
        <p className="text-xs text-[var(--color-destructive)] mt-2">
          Over budget by {formatCost(spend - budget)}
        </p>
      )}
    </div>
  )
}
