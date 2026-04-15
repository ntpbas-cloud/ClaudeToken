import { AssistantEntrySchema, TurnDurationSchema, AiTitleSchema, CustomTitleSchema } from '~/lib/schemas'
import { calcCost, type TokenUsage } from '~/lib/pricing'

export interface ParsedMessage {
  uuid: string
  sessionId: string
  timestamp: string
  model: string
  inputTokens: number
  outputTokens: number
  cacheCreationTokens: number
  cacheReadTokens: number
  cacheEphemeral5mTokens: number
  cacheEphemeral1hTokens: number
  estimatedCostUsd: number
  stopReason: string | null
  isSidechain: boolean
}

export interface ParsedTurnDuration { parentUuid: string; durationMs: number }
export interface ParsedTitle { sessionId: string; title: string; isCustom: boolean }
export interface SessionMeta {
  sessionId: string
  entrypoint: string | null
  slug: string | null
  cwd: string | null
  startedAt: string | null
  endedAt: string | null
}

export type ParseResult =
  | { type: 'message'; data: ParsedMessage }
  | { type: 'turn_duration'; data: ParsedTurnDuration }
  | { type: 'title'; data: ParsedTitle }
  | { type: 'meta'; data: SessionMeta }
  | { type: 'skip' }

export function parseEntry(raw: unknown): ParseResult {
  if (!raw || typeof raw !== 'object') return { type: 'skip' }
  const entry = raw as Record<string, unknown>
  const type = entry.type

  if (type === 'assistant') {
    const parsed = AssistantEntrySchema.safeParse(raw)
    if (!parsed.success) return { type: 'skip' }
    const data = parsed.data
    const model = data.message.model
    if (model === '<synthetic>') return { type: 'skip' }
    const u = data.message.usage
    if (u.input_tokens === 0 && u.output_tokens === 0 &&
        u.cache_creation_input_tokens === 0 && u.cache_read_input_tokens === 0) {
      return { type: 'skip' }
    }
    const tokenUsage: TokenUsage = {
      inputTokens: u.input_tokens,
      outputTokens: u.output_tokens,
      cacheCreationTokens: u.cache_creation_input_tokens,
      cacheReadTokens: u.cache_read_input_tokens,
      cacheEphemeral5mTokens: u.cache_creation?.ephemeral_5m_input_tokens ?? 0,
      cacheEphemeral1hTokens: u.cache_creation?.ephemeral_1h_input_tokens ?? 0,
    }
    return {
      type: 'message',
      data: {
        uuid: data.uuid,
        sessionId: data.sessionId,
        timestamp: data.timestamp,
        model,
        ...tokenUsage,
        estimatedCostUsd: calcCost(model, tokenUsage),
        stopReason: data.message.stop_reason ?? null,
        isSidechain: data.isSidechain,
      },
    }
  }

  if (type === 'system' && entry.subtype === 'turn_duration') {
    const p = TurnDurationSchema.safeParse(raw)
    if (!p.success) return { type: 'skip' }
    return { type: 'turn_duration', data: { parentUuid: p.data.parentUuid, durationMs: p.data.durationMs } }
  }

  if (type === 'ai-title') {
    const p = AiTitleSchema.safeParse(raw)
    if (!p.success) return { type: 'skip' }
    return { type: 'title', data: { sessionId: p.data.sessionId, title: p.data.aiTitle, isCustom: false } }
  }

  if (type === 'custom-title') {
    const p = CustomTitleSchema.safeParse(raw)
    if (!p.success) return { type: 'skip' }
    return { type: 'title', data: { sessionId: p.data.sessionId, title: p.data.customTitle, isCustom: true } }
  }

  if (type === 'user' || type === 'assistant') {
    const sessionId = entry.sessionId as string | undefined
    if (sessionId) {
      return {
        type: 'meta',
        data: {
          sessionId,
          entrypoint: (entry.entrypoint as string) ?? null,
          slug: (entry.slug as string) ?? null,
          cwd: (entry.cwd as string) ?? null,
          startedAt: (entry.timestamp as string) ?? null,
          endedAt: (entry.timestamp as string) ?? null,
        },
      }
    }
  }

  return { type: 'skip' }
}
