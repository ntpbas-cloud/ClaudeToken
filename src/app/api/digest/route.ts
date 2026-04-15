import { NextResponse, type NextRequest } from 'next/server'
import { generateWeeklyDigest, isoWeekKey } from '~/lib/digest'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  let reference = new Date()
  if (body?.week && typeof body.week === 'string') {
    const match = body.week.match(/(\d{4})-W(\d{2})/)
    if (match) {
      const [, year, week] = match
      const jan4 = new Date(Date.UTC(Number(year), 0, 4))
      const jan4Day = jan4.getUTCDay() || 7
      const mondayW1 = new Date(jan4)
      mondayW1.setUTCDate(jan4.getUTCDate() - jan4Day + 1)
      reference = new Date(mondayW1.getTime() + (Number(week) - 1) * 7 * 86400_000)
    }
  }
  const row = generateWeeklyDigest(reference)
  return NextResponse.json({ week: row.week, generatedFor: isoWeekKey(reference) })
}
