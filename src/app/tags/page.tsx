import Link from 'next/link'
import { PageHeader } from '~/components/page-header'
import { PeriodFilter } from '~/components/period-filter'
import { getTagsWithStats } from '~/lib/queries'
import { parsePeriod, periodLabel } from '~/lib/period'
import { formatCost } from '~/lib/format'

export const dynamic = 'force-dynamic'

export default async function TagsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>
}) {
  const { period: p } = await searchParams
  const { period, key } = parsePeriod(p)
  const tags = getTagsWithStats(period)
  const total = tags.reduce((s, t) => s + t.totalCost, 0)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Tags"
        subtitle={`${tags.length} tag${tags.length === 1 ? '' : 's'} · ${periodLabel(key)}`}
        actions={<PeriodFilter current={key} />}
      />

      {tags.length === 0 ? (
        <div className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">
          No tags yet. Open a session and add tags to categorize your work.
        </div>
      ) : (
        <div className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] border-b border-[var(--color-border)]">
                <th className="py-3 px-4 text-left font-medium">Tag</th>
                <th className="py-3 px-4 text-right font-medium">Sessions</th>
                <th className="py-3 px-4 text-right font-medium">Messages</th>
                <th className="py-3 px-4 text-right font-medium">Cost</th>
                <th className="py-3 px-4 text-right font-medium">Share</th>
              </tr>
            </thead>
            <tbody>
              {tags.map((t) => {
                const share = total > 0 ? t.totalCost / total : 0
                return (
                  <tr key={t.tag} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="py-3 px-4">
                      <Link
                        href={`/tags/${encodeURIComponent(t.tag)}${p ? `?period=${p}` : ''}`}
                        className="inline-block px-2 py-0.5 text-xs rounded-full bg-[var(--color-secondary)] hover:shadow-ring-hover"
                      >
                        {t.tag}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-right">{t.sessionCount}</td>
                    <td className="py-3 px-4 text-right">{t.messageCount.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right text-[var(--color-terracotta)] font-medium">
                      {formatCost(t.totalCost)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-[var(--color-secondary)] rounded overflow-hidden">
                          <div
                            className="h-full bg-[var(--color-terracotta)]"
                            style={{ width: `${share * 100}%` }}
                          />
                        </div>
                        <span className="text-xs w-12 text-[var(--color-muted-foreground)]">
                          {(share * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
