import { NextResponse } from 'next/server'
import { runSync } from '~/lib/sync'

export const runtime = 'nodejs'

export async function POST() {
  try {
    const result = await runSync()
    return NextResponse.json(result)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
