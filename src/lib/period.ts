import type { Period } from '~/lib/queries'

export function parsePeriod(p: string | undefined): { period: Period; key: string } {
  if (p === 'all') return { period: null, key: 'all' }
  if (p === '90') return { period: 90, key: '90' }
  return { period: 30, key: '30' }
}

export function periodLabel(key: string): string {
  if (key === 'all') return 'All time'
  if (key === '90') return 'Last 90 days'
  return 'Last 30 days'
}
