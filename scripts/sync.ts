import { runSync } from '../src/lib/sync'

runSync()
  .then((r) => {
    console.log(`Synced ${r.filesProcessed} files, ${r.messagesAdded} new messages in ${(r.durationMs / 1000).toFixed(1)}s`)
    if (r.errors > 0) console.log(`${r.errors} errors`)
  })
  .catch(console.error)
