import Link from 'next/link'
import { PageHeader } from '~/components/page-header'
import { GenerateDigestButton } from '~/components/generate-digest-button'
import { listDigests } from '~/lib/digest'
import { formatCost } from '~/lib/format'

export const dynamic = 'force-dynamic'

export default async function DigestsPage() {
  const digests = listDigests()

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Weekly Digests"
        subtitle="Auto-generated every Monday — read past weeks at a glance"
        actions={<GenerateDigestButton />}
      />

      {digests.length === 0 ? (
        <div className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">
          No digests yet. Click <span className="font-medium">Generate now</span> to create one for this week.
        </div>
      ) : (
        <ul className="space-y-3">
          {digests.map((d) => (
            <li key={d.week}>
              <Link
                href={`/digests/${encodeURIComponent(d.week)}`}
                className="block bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring hover:shadow-ring-hover p-5 transition"
              >
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="font-medium">{d.week}</p>
                    <p className="text-xs text-[var(--color-muted-foreground)] mt-1">
                      {d.startedAt?.slice(0, 10)} → {d.endedAt?.slice(0, 10)} ·{' '}
                      {d.messageCount.toLocaleString()} messages
                    </p>
                  </div>
                  <span className="text-lg text-[var(--color-terracotta)]" style={{ fontFamily: 'Georgia, serif' }}>
                    {formatCost(d.cost)}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
