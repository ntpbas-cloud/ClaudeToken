import { homedir, platform } from 'node:os'
import { join, basename } from 'node:path'
import { readdirSync, statSync, openSync, readSync, closeSync } from 'node:fs'

export function getClaudeProjectsDir(): string {
  return join(homedir(), '.claude', 'projects')
}

export function extractCwdFromSession(projectPath: string): string | null {
  const files = getSessionFiles(projectPath)

  try {
    for (const entry of readdirSync(projectPath)) {
      const subPath = join(projectPath, entry)
      try {
        if (statSync(subPath).isDirectory()) {
          files.push(...getSessionFiles(subPath))
          const subagents = join(subPath, 'subagents')
          try {
            if (statSync(subagents).isDirectory()) files.push(...getSessionFiles(subagents))
          } catch {}
        }
      } catch {}
    }
  } catch {}

  for (const file of files) {
    try {
      const fd = openSync(file, 'r')
      const buf = Buffer.alloc(4096)
      const bytes = readSync(fd, buf, 0, 4096, 0)
      closeSync(fd)
      for (const line of buf.slice(0, bytes).toString('utf8').split('\n')) {
        if (!line.trim()) continue
        try {
          const entry = JSON.parse(line)
          if (typeof entry.cwd === 'string') return entry.cwd
        } catch {}
      }
    } catch {}
  }

  return smartDecodeFolderName(basename(projectPath))
}

function smartDecodeFolderName(folderName: string): string | null {
  if (!folderName.startsWith('-')) return null
  const parts = folderName.slice(1).split('-')
  const isWindows = platform() === 'win32'
  let currentPath = isWindows ? `${parts.shift()}:\\` : '/'
  let i = 0

  while (i < parts.length) {
    let found = false
    for (let j = parts.length; j > i; j--) {
      const segment = parts.slice(i, j).join('-')
      const candidate = join(currentPath, segment)
      try {
        statSync(candidate)
        currentPath = candidate
        i = j
        found = true
        break
      } catch {}
    }
    if (!found) {
      currentPath = join(currentPath, parts.slice(i).join('-'))
      break
    }
  }
  return currentPath
}

export function getDisplayName(cwd: string): string {
  const home = homedir()
  let rel = cwd.startsWith(home) ? cwd.slice(home.length + 1) : cwd
  const segs = rel.split(/[/\\]/).filter(Boolean)
  if (segs.length <= 1) return segs[0] || cwd
  return segs.slice(-2).join('/')
}

export function scanProjectFolders() {
  const dir = getClaudeProjectsDir()
  let entries: string[]
  try { entries = readdirSync(dir) } catch { return [] }

  return entries
    .filter((name) => {
      try { return statSync(join(dir, name)).isDirectory() } catch { return false }
    })
    .map((name) => {
      const fullPath = join(dir, name)
      const cwd = extractCwdFromSession(fullPath)
      return {
        id: name,
        cwd,
        displayName: cwd ? getDisplayName(cwd) : name,
        path: fullPath,
      }
    })
}

export function getSessionFiles(projectPath: string): string[] {
  try {
    return readdirSync(projectPath)
      .filter((n) => n.endsWith('.jsonl'))
      .map((n) => join(projectPath, n))
  } catch { return [] }
}

export function extractSessionId(filePath: string): string {
  return basename(filePath, '.jsonl')
}
