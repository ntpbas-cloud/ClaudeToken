import type { Insight } from '~/lib/insights'
import { AlertTriangle, Info, Lightbulb, CheckCircle2 } from 'lucide-react'

const icons = {
  info: Info,
  warn: AlertTriangle,
  tip: Lightbulb,
  success: CheckCircle2,
}

const colors = {
  info: 'var(--color-stone)',
  warn: '#d97757',
  tip: 'var(--color-terracotta)',
  success: '#5e8b5e',
}

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) return null
  return (
    <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-6">
      <h2 className="text-xl mb-4">Insights</h2>
      <ul className="space-y-4">
        {insights.map((i, idx) => {
          const Icon = icons[i.kind]
          return (
            <li key={idx} className="flex gap-3">
              <Icon size={18} className="flex-shrink-0 mt-0.5" style={{ color: colors[i.kind] }} />
              <div>
                <p className="text-sm font-medium">{i.title}</p>
                <p className="text-xs text-[var(--color-muted-foreground)] mt-0.5">{i.detail}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
