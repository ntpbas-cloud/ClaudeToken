'use client'

import { useState } from 'react'
import { FileDown } from 'lucide-react'

export function ExportButton({ period }: { period: string }) {
  const [name, setName] = useState('Claude User')
  const [open, setOpen] = useState(false)

  function download() {
    const url = `/api/export-pdf?period=${encodeURIComponent(period)}&name=${encodeURIComponent(name)}`
    window.open(url, '_blank')
    setOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-card)] shadow-ring hover:shadow-ring-hover transition"
      >
        <FileDown size={14} />
        Export PDF
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-72 bg-[var(--color-card)] rounded-[var(--radius-lg)] shadow-ring shadow-whisper p-4 z-10">
          <label className="block text-xs text-[var(--color-muted-foreground)] mb-1">
            Account name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-background)] shadow-ring focus:outline-none focus:shadow-ring-hover"
          />
          <div className="flex justify-end gap-2 mt-3">
            <button
              onClick={() => setOpen(false)}
              className="px-3 py-1.5 text-sm text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
            >
              Cancel
            </button>
            <button
              onClick={download}
              className="px-3 py-1.5 text-sm rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90"
            >
              Download
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
