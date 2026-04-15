import { NextResponse, type NextRequest } from 'next/server'
import { addSessionTag, removeSessionTag } from '~/lib/queries'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  if (!body?.sessionId || !body?.tag) {
    return NextResponse.json({ error: 'sessionId and tag required' }, { status: 400 })
  }
  addSessionTag(body.sessionId, body.tag)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url)
  const sessionId = url.searchParams.get('sessionId')
  const tag = url.searchParams.get('tag')
  if (!sessionId || !tag) {
    return NextResponse.json({ error: 'sessionId and tag required' }, { status: 400 })
  }
  removeSessionTag(sessionId, tag)
  return NextResponse.json({ ok: true })
}
