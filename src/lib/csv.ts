function escape(value: unknown): string {
  if (value === null || value === undefined) return ''
  const s = String(value)
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export function toCsv<T extends Record<string, unknown>>(rows: T[], columns: Array<keyof T | { key: keyof T; label: string }>): string {
  const defs = columns.map((c) => (typeof c === 'object' ? c : { key: c, label: String(c) }))
  const header = defs.map((d) => escape(d.label)).join(',')
  const body = rows.map((r) => defs.map((d) => escape(r[d.key])).join(',')).join('\n')
  return header + '\n' + body
}
