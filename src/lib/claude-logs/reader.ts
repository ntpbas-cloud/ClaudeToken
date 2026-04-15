import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'

export async function* readSessionFile(
  filePath: string,
  fromOffset = 0,
): AsyncGenerator<{ data: unknown; offset: number }> {
  const stream = createReadStream(filePath, { start: fromOffset, encoding: 'utf8' })
  const rl = createInterface({ input: stream, crlfDelay: Infinity })
  let offset = fromOffset
  for await (const line of rl) {
    offset += Buffer.byteLength(line, 'utf8') + 1
    if (!line.trim()) continue
    try { yield { data: JSON.parse(line), offset } } catch {}
  }
}
