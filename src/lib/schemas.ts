import { z } from 'zod'

export const UsageSchema = z.object({
  input_tokens: z.number(),
  output_tokens: z.number(),
  cache_creation_input_tokens: z.number().default(0),
  cache_read_input_tokens: z.number().default(0),
  cache_creation: z.object({
    ephemeral_5m_input_tokens: z.number().default(0),
    ephemeral_1h_input_tokens: z.number().default(0),
  }).passthrough().optional(),
}).passthrough()

export const AssistantEntrySchema = z.object({
  type: z.literal('assistant'),
  uuid: z.string(),
  timestamp: z.string(),
  sessionId: z.string(),
  isSidechain: z.boolean().default(false),
  cwd: z.string().optional(),
  entrypoint: z.string().optional(),
  slug: z.string().optional(),
  message: z.object({
    model: z.string(),
    role: z.literal('assistant'),
    usage: UsageSchema,
    stop_reason: z.string().optional().nullable(),
  }).passthrough(),
}).passthrough()

export const TurnDurationSchema = z.object({
  type: z.literal('system'),
  subtype: z.literal('turn_duration'),
  durationMs: z.number(),
  parentUuid: z.string(),
}).passthrough()

export const AiTitleSchema = z.object({
  type: z.literal('ai-title'),
  sessionId: z.string(),
  aiTitle: z.string(),
}).passthrough()

export const CustomTitleSchema = z.object({
  type: z.literal('custom-title'),
  sessionId: z.string(),
  customTitle: z.string(),
}).passthrough()
