import { NextResponse, type NextRequest } from 'next/server'
import { buildReport } from '~/lib/pdf'
import { parsePeriod } from '~/lib/period'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const { period } = parsePeriod(url.searchParams.get('period') ?? undefined)
  const accountName = url.searchParams.get('name') ?? 'Claude User'

  try {
    const buf = await buildReport({ accountName, days: period })
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="claude-usage-${period ?? 'all'}-${new Date().toISOString().slice(0, 10)}.pdf"`,
      },
    })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
