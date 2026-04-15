export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  if (process.env.CLAUDE_USAGE_WATCHER_STARTED) return
  process.env.CLAUDE_USAGE_WATCHER_STARTED = '1'

  const { startWatcher } = await import('~/lib/watcher')
  startWatcher()
}
