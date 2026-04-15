import type { NextConfig } from 'next'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  serverExternalPackages: ['better-sqlite3', 'pdfkit'],
  outputFileTracingRoot: __dirname,
}

export default nextConfig
