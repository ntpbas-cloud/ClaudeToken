import { statSync } from 'node:fs'
import { eq, sql } from 'drizzle-orm'
import { getDb } from '~/lib/db/client'
import { projects, sessions, messages, syncState } from '~/lib/db/schema'
import { scanProjectFolders, getSessionFiles, extractSessionId } from '~/lib/claude-logs/paths'
import { readSessionFile } from '~/lib/claude-logs/reader'
import { parseEntry, type ParsedMessage, type ParsedTurnDuration } from '~/lib/claude-logs/parser'

export interface SyncResult {
  projectsFound: number
  filesProcessed: number
  messagesAdded: number
  errors: number
  durationMs: number
}

export async function runSync(): Promise<SyncResult> {
  const startTime = Date.now()
  const db = getDb()
  let filesProcessed = 0
  let messagesAdded = 0
  let errors = 0

  const projectFolders = scanProjectFolders()

  for (const project of projectFolders) {
    db.insert(projects).values({
      id: project.id, cwd: project.cwd, displayName: project.displayName,
    }).onConflictDoUpdate({
      target: projects.id,
      set: { cwd: project.cwd, displayName: project.displayName },
    }).run()

    for (const filePath of getSessionFiles(project.path)) {
      try {
        const sessionId = extractSessionId(filePath)
        let fileStat: ReturnType<typeof statSync>
        try { fileStat = statSync(filePath) } catch { continue }

        const existing = db.select({
          lastParsedOffset: sessions.lastParsedOffset,
          fileSize: sessions.fileSize,
        }).from(sessions).where(eq(sessions.filePath, filePath)).get()

        const currentSize = fileStat.size
        const fromOffset = existing?.lastParsedOffset ?? 0
        if (existing && fromOffset >= currentSize) continue
        const effectiveOffset = fromOffset > currentSize ? 0 : fromOffset

        db.insert(sessions).values({
          id: sessionId, projectId: project.id, filePath,
          lastParsedOffset: 0, fileSize: 0,
        }).onConflictDoNothing().run()

        const newMessages: ParsedMessage[] = []
        const turnDurations: ParsedTurnDuration[] = []
        let title: string | null = null
        let slug: string | null = null
        let entrypoint: string | null = null
        let firstTs: string | null = null
        let lastTs: string | null = null
        let lastOffset = effectiveOffset

        for await (const { data, offset } of readSessionFile(filePath, effectiveOffset)) {
          const r = parseEntry(data)
          switch (r.type) {
            case 'message': newMessages.push(r.data); break
            case 'turn_duration': turnDurations.push(r.data); break
            case 'title':
              if (r.data.isCustom || !title) title = r.data.title
              break
            case 'meta':
              if (!entrypoint && r.data.entrypoint) entrypoint = r.data.entrypoint
              if (!slug && r.data.slug) slug = r.data.slug
              if (!firstTs && r.data.startedAt) firstTs = r.data.startedAt
              if (r.data.endedAt) lastTs = r.data.endedAt
              break
          }
          lastOffset = offset
        }

        const durationMap = new Map<string, number>()
        for (const td of turnDurations) durationMap.set(td.parentUuid, td.durationMs)

        if (newMessages.length > 0) {
          const BATCH = 500
          for (let i = 0; i < newMessages.length; i += BATCH) {
            const batch = newMessages.slice(i, i + BATCH)
            db.transaction((tx) => {
              for (const m of batch) {
                tx.insert(messages).values({
                  uuid: m.uuid, sessionId: m.sessionId, timestamp: m.timestamp,
                  model: m.model, inputTokens: m.inputTokens, outputTokens: m.outputTokens,
                  cacheCreationTokens: m.cacheCreationTokens, cacheReadTokens: m.cacheReadTokens,
                  cacheEphemeral5mTokens: m.cacheEphemeral5mTokens,
                  cacheEphemeral1hTokens: m.cacheEphemeral1hTokens,
                  estimatedCostUsd: m.estimatedCostUsd, stopReason: m.stopReason,
                  durationMs: durationMap.get(m.uuid) ?? null, isSidechain: m.isSidechain,
                }).onConflictDoNothing().run()
              }
            })
          }
          messagesAdded += newMessages.length
        }

        const totals = db.select({
          messageCount: sql<number>`count(*)`,
          totalInput: sql<number>`coalesce(sum(${messages.inputTokens}), 0)`,
          totalOutput: sql<number>`coalesce(sum(${messages.outputTokens}), 0)`,
          totalCacheCreation: sql<number>`coalesce(sum(${messages.cacheCreationTokens}), 0)`,
          totalCacheRead: sql<number>`coalesce(sum(${messages.cacheReadTokens}), 0)`,
          totalCost: sql<number>`coalesce(sum(${messages.estimatedCostUsd}), 0)`,
          minTs: sql<string>`min(${messages.timestamp})`,
          maxTs: sql<string>`max(${messages.timestamp})`,
        }).from(messages).where(eq(messages.sessionId, sessionId)).get()

        db.update(sessions).set({
          title: title ?? undefined, slug: slug ?? undefined,
          entrypoint: entrypoint ?? undefined,
          startedAt: totals?.minTs ?? firstTs ?? undefined,
          endedAt: totals?.maxTs ?? lastTs ?? undefined,
          messageCount: totals?.messageCount ?? 0,
          totalInputTokens: totals?.totalInput ?? 0,
          totalOutputTokens: totals?.totalOutput ?? 0,
          totalCacheCreationTokens: totals?.totalCacheCreation ?? 0,
          totalCacheReadTokens: totals?.totalCacheRead ?? 0,
          totalCost: totals?.totalCost ?? 0,
          lastParsedOffset: lastOffset, fileSize: currentSize,
        }).where(eq(sessions.id, sessionId)).run()

        if (firstTs || lastTs) {
          const proj = db.select().from(projects).where(eq(projects.id, project.id)).get()
          const updates: Record<string, string> = {}
          if (firstTs && (!proj?.firstSeenAt || firstTs < proj.firstSeenAt)) updates.firstSeenAt = firstTs
          if (lastTs && (!proj?.lastActiveAt || lastTs > proj.lastActiveAt)) updates.lastActiveAt = lastTs
          if (Object.keys(updates).length > 0) {
            db.update(projects).set(updates).where(eq(projects.id, project.id)).run()
          }
        }

        filesProcessed++
      } catch (e) {
        errors++
        console.error(`[sync] ${filePath}:`, (e as Error).message)
      }
    }
  }

  const now = new Date().toISOString()
  db.insert(syncState).values({ key: 'lastSyncAt', value: now, updatedAt: now })
    .onConflictDoUpdate({ target: syncState.key, set: { value: now, updatedAt: now } }).run()

  return {
    projectsFound: projectFolders.length,
    filesProcessed, messagesAdded, errors,
    durationMs: Date.now() - startTime,
  }
}
