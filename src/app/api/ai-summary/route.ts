import { NextResponse, type NextRequest } from 'next/server'
import { buildSummaryPrompt, generateAiSummary } from '~/lib/ai-summary'
import { getSetting } from '~/lib/queries'

export const runtime = 'nodejs'

export async function GET() {
  const prompt = buildSummaryPrompt()
  return NextResponse.json({ prompt })
}

export async function POST(req: NextRequest) {
  let apiKey = ''

  const body = await req.json().catch(() => null)
  apiKey = body?.apiKey ?? getSetting('anthropicApiKey') ?? ''

  if (!apiKey) {
    return NextResponse.json(
      { error: 'API key required. Set it in Settings or pass as { apiKey: "sk-..." }' },
      { status: 400 },
    )
  }

  const result = await generateAiSummary(apiKey)
  return NextResponse.json(result)
}
