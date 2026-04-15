'use client'

import { FileSpreadsheet } from 'lucide-react'

export function CsvButton({
  type,
  period,
}: {
  type: 'projects' | 'sessions' | 'models' | 'daily'
  period?: string
}) {
  function download() {
    const url = `/api/export-csv?type=${type}${period ? `&period=${period}` : ''}`
    window.open(url, '_blank')
  }
  return (
    <button
      onClick={download}
      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-card)] shadow-ring hover:shadow-ring-hover transition"
    >
      <FileSpreadsheet size={14} />
      Export CSV
    </button>
  )
}
