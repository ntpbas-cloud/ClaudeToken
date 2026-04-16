'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, FolderKanban, MessagesSquare, Cpu, Database, Settings, Flame, TrendingUp, Tag, FileText, GitCompareArrows, Microscope } from 'lucide-react'
import { ThemeToggle } from './theme-toggle'

const nav = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/sessions', label: 'Sessions', icon: MessagesSquare },
  { href: '/tags', label: 'Tags', icon: Tag },
  { href: '/compare', label: 'Compare', icon: GitCompareArrows },
  { href: '/patterns', label: 'Patterns', icon: Microscope },
  { href: '/models', label: 'Models', icon: Cpu },
  { href: '/cache', label: 'Cache', icon: Database },
  { href: '/heatmap', label: 'Heatmap', icon: Flame },
  { href: '/forecast', label: 'Forecast', icon: TrendingUp },
  { href: '/digests', label: 'Digests', icon: FileText },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  return (
    <aside
      className="shrink-0 border-r border-[var(--color-border)] bg-[var(--color-card)] flex flex-col"
      style={{ width: 'var(--sidebar-width)' }}
    >
      <div className="px-6 py-6 border-b border-[var(--color-border)]">
        <h1 className="text-xl font-medium text-[var(--color-terracotta)]" style={{ fontFamily: 'Georgia, serif' }}>
          Claude Usage
        </h1>
        <p className="text-xs text-[var(--color-muted-foreground)] mt-1">Local token tracker</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-[var(--radius-md)] text-sm transition-colors ${
                active
                  ? 'bg-[var(--color-secondary)] text-[var(--color-foreground)]'
                  : 'text-[var(--color-charcoal)] hover:bg-[var(--color-secondary)]/60'
              }`}
            >
              <Icon size={16} className={active ? 'text-[var(--color-terracotta)]' : 'text-[var(--color-stone)]'} />
              {label}
            </Link>
          )
        })}
      </nav>
      <div className="px-4 py-3 border-t border-[var(--color-border)] flex items-center justify-between">
        <span className="text-xs text-[var(--color-muted-foreground)]">v0.1</span>
        <ThemeToggle />
      </div>
    </aside>
  )
}
