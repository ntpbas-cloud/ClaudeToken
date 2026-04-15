# Claude Tracking Token

Local dashboard for visualizing Claude Code token usage and estimated API cost.

Reads `.jsonl` session logs from `~/.claude/projects/`, parses token counts, stores in local SQLite, displays via a Next.js web dashboard. No network calls outside localhost.

## Stack

- Next.js 15 (App Router) + React 19
- Tailwind v4 (warm parchment design tokens)
- Drizzle ORM + better-sqlite3
- Recharts, Lucide React, Zod

## Setup

```bash
cd app
pnpm install          # or: npm install / bun install
pnpm sync             # parse ~/.claude/projects/ into data/cache.db
pnpm dev              # start dashboard at http://127.0.0.1:3000
```

The `Sync` button in the UI triggers `/api/sync` to refresh the cache incrementally.

## Project layout

```
app/
├── src/
│   ├── app/                 # Next.js routes
│   │   ├── page.tsx         # Overview dashboard
│   │   ├── layout.tsx
│   │   ├── globals.css      # Tailwind v4 + design tokens
│   │   └── api/sync/        # POST /api/sync
│   ├── components/          # UI (sidebar, KPI cards, chart, sync button)
│   └── lib/
│       ├── claude-logs/     # paths scanner, jsonl reader, entry parser
│       ├── db/              # drizzle schema + sqlite client
│       ├── pricing.ts       # model pricing + cost calculator
│       ├── queries.ts       # dashboard data queries
│       ├── schemas.ts       # Zod schemas for log entries
│       ├── format.ts        # formatTokens / formatCost / etc.
│       └── sync.ts          # incremental sync logic (shared by CLI + API)
├── scripts/
│   └── sync.ts              # CLI: `pnpm sync`
└── data/cache.db            # created on first run (gitignored)
```

## Notes

- Dev server binds to `127.0.0.1` only (not exposed on LAN).
- `data/cache.db` contains only token counts + timestamps — no message content.
- Pricing in `src/lib/pricing.ts` last verified 2026-04-14; update as Anthropic publishes new rates.
