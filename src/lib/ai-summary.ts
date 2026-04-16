import { getOverview, getModelStats, getTopProjects, getForecast } from '~/lib/queries'
import { analyzePatterns } from '~/lib/pattern-analyzer'
import { generateInsights } from '~/lib/insights'
import { formatCost, formatTokens, formatPercent } from '~/lib/format'
import { getModelDisplayName } from '~/lib/pricing'
import { getSetting, setSetting } from '~/lib/queries'

export interface AiSummaryResult {
  prompt: string
  response: string | null
  error: string | null
  generatedAt: string
}

export function buildSummaryPrompt(): string {
  const overview30 = getOverview(30)
  const models = getModelStats(30)
  const top = getTopProjects(30, 5)
  const forecast = getForecast(30)
  const { insights } = analyzePatterns()
  const overviewInsights = generateInsights()

  const lines: string[] = []
  lines.push('You are analyzing Claude Code usage data for a developer. Give a concise monthly review in 5-8 bullet points.')
  lines.push('')
  lines.push('## Data (last 30 days)')
  lines.push(`- Total cost: ${formatCost(overview30.totalCost)}`)
  lines.push(`- Total tokens: ${formatTokens(overview30.totalTokens)}`)
  lines.push(`- Messages: ${overview30.messageCount}`)
  lines.push(`- Sessions: ${overview30.activeSessions}`)
  lines.push(`- Projects: ${overview30.activeProjects}`)
  lines.push(`- Cache hit rate: ${formatPercent(overview30.cacheHitRate)}`)
  lines.push(`- Daily average: ${formatCost(forecast.averageDaily)}`)
  lines.push(`- Monthly projection: ${formatCost(forecast.projectedMonthly)}`)
  lines.push('')
  lines.push('## Models used')
  for (const m of models) {
    lines.push(`- ${getModelDisplayName(m.model)}: ${m.messageCount} msgs, ${formatCost(m.cost)} (${formatTokens(m.inputTokens)} in / ${formatTokens(m.outputTokens)} out)`)
  }
  lines.push('')
  lines.push('## Top projects')
  for (const p of top) {
    lines.push(`- ${p.displayName}: ${p.sessionCount} sessions, ${formatCost(p.cost)}`)
  }
  lines.push('')
  lines.push('## Automated insights')
  for (const i of [...overviewInsights, ...insights]) {
    lines.push(`- [${i.kind}] ${i.title}: ${i.detail}`)
  }
  lines.push('')
  lines.push('## Your task')
  lines.push('Write a brief, actionable monthly review for this developer. Include:')
  lines.push('1. Overall assessment (spending well? wasting?)')
  lines.push('2. The biggest cost driver and what to do about it')
  lines.push('3. Cache efficiency — are they using it well?')
  lines.push('4. Model mix recommendation')
  lines.push('5. One specific tip to save money next month')
  lines.push('Keep it under 200 words. Be direct and specific with numbers.')

  return lines.join('\n')
}

export async function generateAiSummary(apiKey: string): Promise<AiSummaryResult> {
  const prompt = buildSummaryPrompt()
  const generatedAt = new Date().toISOString()

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 512,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      return { prompt, response: null, error: `API error ${res.status}: ${err}`, generatedAt }
    }

    const data = await res.json()
    const text = data.content?.[0]?.text ?? 'No response'

    setSetting('lastAiSummary', text)
    setSetting('lastAiSummaryAt', generatedAt)

    return { prompt, response: text, error: null, generatedAt }
  } catch (e) {
    return { prompt, response: null, error: (e as Error).message, generatedAt }
  }
}

export function getLastAiSummary(): { text: string | null; at: string | null } {
  return {
    text: getSetting('lastAiSummary'),
    at: getSetting('lastAiSummaryAt'),
  }
}
