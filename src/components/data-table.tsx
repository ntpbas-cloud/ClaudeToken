import Link from 'next/link'
import type { ReactNode } from 'react'

export interface Column<T> {
  header: string
  key: string
  render: (row: T) => ReactNode
  align?: 'left' | 'right'
  className?: string
}

export function DataTable<T>({
  rows,
  columns,
  rowHref,
  empty,
}: {
  rows: T[]
  columns: Column<T>[]
  rowHref?: (row: T) => string
  empty?: ReactNode
}) {
  if (rows.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">
        {empty ?? 'No data'}
      </div>
    )
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] border-b border-[var(--color-border)]">
            {columns.map((c) => (
              <th
                key={c.key}
                className={`py-3 px-4 font-medium ${c.align === 'right' ? 'text-right' : 'text-left'}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const href = rowHref?.(row)
            const content = columns.map((c) => (
              <td
                key={c.key}
                className={`py-3 px-4 ${c.align === 'right' ? 'text-right' : ''} ${c.className ?? ''}`}
              >
                {c.render(row)}
              </td>
            ))
            return (
              <tr
                key={i}
                className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-secondary)]/40 transition-colors"
              >
                {href ? (
                  <>
                    {columns.map((c, ci) => (
                      <td
                        key={c.key}
                        className={`py-0 px-0 ${c.align === 'right' ? 'text-right' : ''}`}
                      >
                        <Link
                          href={href}
                          className={`block py-3 px-4 ${c.align === 'right' ? 'text-right' : ''} ${ci === 0 ? 'font-medium' : ''}`}
                        >
                          {c.render(row)}
                        </Link>
                      </td>
                    ))}
                  </>
                ) : (
                  content
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
