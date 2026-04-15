import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core'

export const projects = sqliteTable('projects', {
  id: text('id').primaryKey(),
  cwd: text('cwd'),
  displayName: text('display_name').notNull(),
  firstSeenAt: text('first_seen_at'),
  lastActiveAt: text('last_active_at'),
})

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id),
  filePath: text('file_path').notNull(),
  title: text('title'),
  slug: text('slug'),
  entrypoint: text('entrypoint'),
  startedAt: text('started_at'),
  endedAt: text('ended_at'),
  messageCount: integer('message_count').default(0),
  totalInputTokens: integer('total_input_tokens').default(0),
  totalOutputTokens: integer('total_output_tokens').default(0),
  totalCacheCreationTokens: integer('total_cache_creation_tokens').default(0),
  totalCacheReadTokens: integer('total_cache_read_tokens').default(0),
  totalCost: real('total_cost').default(0),
  lastParsedOffset: integer('last_parsed_offset').default(0),
  fileSize: integer('file_size').default(0),
}, (t) => ({
  projectIdx: index('idx_sessions_project').on(t.projectId),
  startedIdx: index('idx_sessions_started').on(t.startedAt),
}))

export const messages = sqliteTable('messages', {
  uuid: text('uuid').primaryKey(),
  sessionId: text('session_id').notNull().references(() => sessions.id),
  timestamp: text('timestamp').notNull(),
  model: text('model').notNull(),
  inputTokens: integer('input_tokens').default(0),
  outputTokens: integer('output_tokens').default(0),
  cacheCreationTokens: integer('cache_creation_tokens').default(0),
  cacheReadTokens: integer('cache_read_tokens').default(0),
  cacheEphemeral5mTokens: integer('cache_ephemeral_5m_tokens').default(0),
  cacheEphemeral1hTokens: integer('cache_ephemeral_1h_tokens').default(0),
  estimatedCostUsd: real('estimated_cost_usd').default(0),
  stopReason: text('stop_reason'),
  durationMs: integer('duration_ms'),
  isSidechain: integer('is_sidechain', { mode: 'boolean' }).default(false),
}, (t) => ({
  sessionIdx: index('idx_messages_session').on(t.sessionId),
  timestampIdx: index('idx_messages_timestamp').on(t.timestamp),
  modelIdx: index('idx_messages_model').on(t.model),
}))

export const syncState = sqliteTable('sync_state', {
  key: text('key').primaryKey(),
  value: text('value'),
  updatedAt: text('updated_at'),
})

export const digests = sqliteTable('digests', {
  week: text('week').primaryKey(),
  content: text('content').notNull(),
  cost: real('cost').default(0),
  messageCount: integer('message_count').default(0),
  startedAt: text('started_at'),
  endedAt: text('ended_at'),
  createdAt: text('created_at').notNull(),
})

export const sessionTags = sqliteTable('session_tags', {
  sessionId: text('session_id').notNull().references(() => sessions.id),
  tag: text('tag').notNull(),
  createdAt: text('created_at').notNull(),
}, (t) => ({
  sessionIdx: index('idx_tags_session').on(t.sessionId),
  tagIdx: index('idx_tags_tag').on(t.tag),
}))
