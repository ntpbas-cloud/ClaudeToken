import type { Metadata } from 'next'
import { Sidebar } from '~/components/sidebar'
import { ThemeScript } from '~/components/theme-script'
import './globals.css'

export const metadata: Metadata = {
  title: 'Claude Usage',
  description: 'Local dashboard for Claude Code token usage',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="flex-1 p-8 overflow-x-hidden">{children}</main>
        </div>
      </body>
    </html>
  )
}
