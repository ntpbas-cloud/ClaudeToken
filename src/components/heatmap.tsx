interface Cell { dow: number; hour: number; cost: number; messageCount: number }

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function Heatmap({ data, metric = 'cost' }: { data: Cell[]; metric?: 'cost' | 'messages' }) {
  const max = Math.max(
    ...data.map((c) => (metric === 'cost' ? c.cost : c.messageCount)),
    0,
  )
  const map = new Map<string, Cell>()
  for (const c of data) map.set(`${c.dow}-${c.hour}`, c)

  return (
    <div className="overflow-x-auto">
      <table className="border-separate" style={{ borderSpacing: 2 }}>
        <thead>
          <tr>
            <th></th>
            {Array.from({ length: 24 }).map((_, h) => (
              <th
                key={h}
                className="text-[10px] text-[var(--color-muted-foreground)] font-normal pb-1"
                style={{ width: 22 }}
              >
                {h % 3 === 0 ? h : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((label, dow) => (
            <tr key={dow}>
              <td className="pr-2 text-[11px] text-[var(--color-muted-foreground)] text-right">
                {label}
              </td>
              {Array.from({ length: 24 }).map((_, hour) => {
                const c = map.get(`${dow}-${hour}`)
                const value = c ? (metric === 'cost' ? c.cost : c.messageCount) : 0
                const intensity = max > 0 ? value / max : 0
                const bg =
                  intensity === 0
                    ? 'var(--color-secondary)'
                    : `color-mix(in srgb, var(--color-terracotta) ${Math.max(8, intensity * 100)}%, var(--color-secondary))`
                return (
                  <td key={hour}>
                    <div
                      title={`${label} ${hour}:00 · $${(c?.cost ?? 0).toFixed(3)} · ${c?.messageCount ?? 0} msgs`}
                      className="rounded-[3px]"
                      style={{ width: 22, height: 22, background: bg }}
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
