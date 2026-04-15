import { NextResponse, type NextRequest } from 'next/server'
import { setSetting, getSetting } from '~/lib/queries'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const key = new URL(req.url).searchParams.get('key')
  if (!key) return NextResponse.json({ error: 'key required' }, { status: 400 })
  return NextResponse.json({ key, value: getSetting(key) })
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  if (!body?.key || typeof body.value !== 'string') {
    return NextResponse.json({ error: 'key and value required' }, { status: 400 })
  }
  setSetting(body.key, body.value)
  return NextResponse.json({ ok: true })
}
