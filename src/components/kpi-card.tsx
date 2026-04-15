interface KpiCardProps {
  label: string
  value: string
  sublabel?: string
  accent?: boolean
}

export function KpiCard({ label, value, sublabel, accent }: KpiCardProps) {
  return (
    <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-5 hover:shadow-ring-hover transition-shadow">
      <p className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] font-medium">
        {label}
      </p>
      <p
        className={`mt-2 text-3xl ${accent ? 'text-[var(--color-terracotta)]' : 'text-[var(--color-foreground)]'}`}
        style={{ fontFamily: 'Georgia, serif' }}
      >
        {value}
      </p>
      {sublabel && (
        <p className="text-xs text-[var(--color-muted-foreground)] mt-1">{sublabel}</p>
      )}
    </div>
  )
}
