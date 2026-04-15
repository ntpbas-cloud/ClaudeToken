import chokidar from 'chokidar'
import { runSync } from '~/lib/sync'
import { getClaudeProjectsDir } from '~/lib/claude-logs/paths'
import { scheduleDigests } from '~/lib/digest'
import { scheduleNotifier } from '~/lib/notifier'

let timer: NodeJS.Timeout | null = null
let syncing = false
let pendingSync = false

const DEBOUNCE_MS = 3000

async function triggerSync() {
  if (syncing) {
    pendingSync = true
    return
  }
  syncing = true
  try {
    const r = await runSync()
    if (r.messagesAdded > 0 || r.filesProcessed > 0) {
      console.log(
        `[watcher] synced ${r.filesProcessed} files, +${r.messagesAdded} messages (${(r.durationMs / 1000).toFixed(1)}s)`,
      )
    }
  } catch (e) {
    console.error('[watcher] sync error:', (e as Error).message)
  } finally {
    syncing = false
    if (pendingSync) {
      pendingSync = false
      setTimeout(triggerSync, 500)
    }
  }
}

function schedule() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(triggerSync, DEBOUNCE_MS)
}

export function startWatcher() {
  const dir = getClaudeProjectsDir()
  const watcher = chokidar.watch(dir, {
    persistent: true,
    ignoreInitial: true,
    depth: 3,
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 200 },
  })

  watcher.on('ready', () => {
    console.log(`[watcher] watching ${dir}`)
    triggerSync()
    scheduleDigests()
    scheduleNotifier()
  })
  watcher.on('add', (p) => { if (p.endsWith('.jsonl')) schedule() })
  watcher.on('change', (p) => { if (p.endsWith('.jsonl')) schedule() })
  watcher.on('error', (err) => console.error('[watcher] error:', err))
}
