import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHeader } from '~/components/page-header'
import { getDigest } from '~/lib/digest'

export const dynamic = 'force-dynamic'

function renderMarkdown(md: string): string {
  const lines = md.split('\n')
  const html: string[] = []
  let inList = false
  for (const line of lines) {
    if (line.startsWith('# ')) {
      if (inList) { html.push('</ul>'); inList = false }
      html.push(`<h1>${escape(line.slice(2))}</h1>`)
    } else if (line.startsWith('## ')) {
      if (inList) { html.push('</ul>'); inList = false }
      html.push(`<h2>${escape(line.slice(3))}</h2>`)
    } else if (line.startsWith('- ')) {
      if (!inList) { html.push('<ul>'); inList = true }
      html.push(`<li>${inline(line.slice(2))}</li>`)
    } else if (line.trim() === '') {
      if (inList) { html.push('</ul>'); inList = false }
    } else {
      if (inList) { html.push('</ul>'); inList = false }
      html.push(`<p>${inline(line)}</p>`)
    }
  }
  if (inList) html.push('</ul>')
  return html.join('\n')
}

function escape(s: string) {
  return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!))
}
function inline(s: string): string {
  return escape(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
}

export default async function DigestDetailPage({
  params,
}: {
  params: Promise<{ week: string }>
}) {
  const { week: raw } = await params
  const week = decodeURIComponent(raw)
  const digest = getDigest(week)
  if (!digest) notFound()

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          href="/digests"
          className="text-xs text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
        >
          ← All digests
        </Link>
      </div>
      <PageHeader
        title={week}
        subtitle={`Generated ${new Date(digest.createdAt).toLocaleString()}`}
      />
      <article
        className="bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring p-8 digest-content"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(digest.content) }}
      />
      <style>{`
        .digest-content h1 { font-family: Georgia, serif; font-size: 1.875rem; margin-bottom: 0.75rem; }
        .digest-content h2 { font-family: Georgia, serif; font-size: 1.25rem; margin-top: 1.5rem; margin-bottom: 0.5rem; }
        .digest-content ul { list-style: disc; padding-left: 1.5rem; }
        .digest-content li { margin: 0.25rem 0; font-size: 0.875rem; }
        .digest-content p { font-size: 0.875rem; margin: 0.5rem 0; }
      `}</style>
    </div>
  )
}
