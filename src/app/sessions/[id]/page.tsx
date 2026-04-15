import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHeader } from '~/components/page-header'
import { KpiCard } from '~/components/kpi-card'
import { TagEditor } from '~/components/tag-editor'
import { getSessionById, getSessionMessages, getSessionTags, getAllKnownTags } from '~/lib/queries'
import { formatTokens, formatCost, formatDuration } from '~/lib/format'
import { getModelDisplayName } from '~/lib/pricing'

export const dynamic = 'force-dynamic'

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: rawId } = await params
  const id = decodeURIComponent(rawId)

  const session = getSessionById(id)
  if (!session) notFound()

  const msgs = getSessionMessages(id)
  const tags = getSessionTags(id)
  const allTags = getAllKnownTags()
  const totalTokens =
    (session.totalInputTokens ?? 0) +
    (session.totalOutputTokens ?? 0) +
    (session.totalCacheCreationTokens ?? 0) +
    (session.totalCacheReadTokens ?? 0)

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <Link
          href={`/projects/${encodeURIComponent(session.projectId)}`}
          className="text-xs text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
        >
          ← {session.projectName}
        </Link>
      </div>
      <PageHeader
        title={session.title ?? session.slug ?? session.id.slice(0, 12)}
        subtitle={
          session.entrypoint
            ? `${session.entrypoint} · ${session.id}`
            : session.id
        }
      />

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-4">
        <div className="flex items-center gap-3">
          <span className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] font-medium">
            Tags
          </span>
          <TagEditor sessionId={session.id} initial={tags} known={allTags} />
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Total Cost" value={formatCost(session.totalCost ?? 0)} accent />
        <KpiCard label="Tokens" value={formatTokens(totalTokens)} />
        <KpiCard label="Messages" value={(session.messageCount ?? 0).toLocaleString()} />
        <KpiCard
          label="Started"
          value={session.startedAt ? new Date(session.startedAt).toLocaleDateString() : '—'}
          sublabel={session.startedAt ? new Date(session.startedAt).toLocaleTimeString() : undefined}
        />
      </section>

      <section className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-2">
        <div className="px-4 pt-4 pb-2 flex items-baseline justify-between">
          <h2 className="text-xl">Message Timeline</h2>
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {msgs.length} assistant messages
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)] border-b border-[var(--color-border)]">
                <th className="py-3 px-4 text-left font-medium">Time</th>
                <th className="py-3 px-4 text-left font-medium">Model</th>
                <th className="py-3 px-4 text-right font-medium">Input</th>
                <th className="py-3 px-4 text-right font-medium">Output</th>
                <th className="py-3 px-4 text-right font-medium">Cache R/W</th>
                <th className="py-3 px-4 text-right font-medium">Duration</th>
                <th className="py-3 px-4 text-right font-medium">Cost</th>
              </tr>
            </thead>
            <tbody>
              {msgs.map((m) => (
                <tr key={m.uuid} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="py-2 px-4 text-xs text-[var(--color-muted-foreground)] whitespace-nowrap">
                    {new Date(m.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-2 px-4 text-xs">{getModelDisplayName(m.model)}</td>
                  <td className="py-2 px-4 text-right font-mono text-xs">
                    {formatTokens(m.inputTokens ?? 0)}
                  </td>
                  <td className="py-2 px-4 text-right font-mono text-xs">
                    {formatTokens(m.outputTokens ?? 0)}
                  </td>
                  <td className="py-2 px-4 text-right font-mono text-xs text-[var(--color-muted-foreground)]">
                    {formatTokens(m.cacheReadTokens ?? 0)} / {formatTokens(m.cacheCreationTokens ?? 0)}
                  </td>
                  <td className="py-2 px-4 text-right text-xs text-[var(--color-muted-foreground)]">
                    {m.durationMs ? formatDuration(m.durationMs) : '—'}
                  </td>
                  <td className="py-2 px-4 text-right text-xs text-[var(--color-terracotta)]">
                    {formatCost(m.estimatedCostUsd ?? 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {msgs.length === 0 && (
            <div className="py-12 text-center text-sm text-[var(--color-muted-foreground)]">
              No assistant messages recorded.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
