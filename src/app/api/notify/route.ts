import { NextResponse } from 'next/server'
import { buildDailySummary, sendWebhook } from '~/lib/notifier'
import { getSetting } from '~/lib/queries'

export const runtime = 'nodejs'

export async function POST() {
  const url = getSetting('webhookUrl')
  if (!url) {
    return NextResponse.json({ error: 'No webhook URL configured' }, { status: 400 })
  }
  const summary = buildDailySummary()
  const result = await sendWebhook(summary.text, url)
  return NextResponse.json({ ok: result.ok, status: result.status, preview: summary.text })
}

export async function GET() {
  const summary = buildDailySummary()
  return NextResponse.json({ preview: summary.text })
}
