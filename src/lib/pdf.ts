import PDFDocument from 'pdfkit'
import { getOverview, getDailyUsage, getModelStats, getTopProjects } from '~/lib/queries'
import type { Period } from '~/lib/queries'
import { formatCost, formatTokens, formatPercent } from '~/lib/format'
import { getModelDisplayName } from '~/lib/pricing'

const TERRACOTTA = '#c96442'
const CHARCOAL = '#4d4c48'
const STONE = '#87867f'
const PARCHMENT = '#f5f4ed'

export async function buildReport(opts: {
  accountName: string
  days: Period
}): Promise<Buffer> {
  const { accountName, days } = opts
  const overview = getOverview(days)
  const daily = getDailyUsage(days)
  const models = getModelStats(days)
  const topProjects = getTopProjects(days, 10)

  const doc = new PDFDocument({
    size: 'A4',
    margin: 48,
    bufferPages: true,
    info: { Title: 'Claude Usage Report', Author: accountName },
  })

  const chunks: Buffer[] = []
  doc.on('data', (c) => chunks.push(c as Buffer))
  const done = new Promise<void>((resolve) => doc.on('end', () => resolve()))

  const period = days ? `Last ${days} days` : 'All time'

  doc.rect(0, 0, doc.page.width, 100).fill(PARCHMENT)
  doc.fillColor(TERRACOTTA).font('Helvetica-Bold').fontSize(22).text('Claude Usage Report', 48, 40)
  doc.fillColor(STONE).font('Helvetica').fontSize(10).text(
    `${accountName} · ${period} · Generated ${new Date().toLocaleDateString()}`,
    48,
    70,
  )

  doc.y = 130
  doc.fillColor(CHARCOAL).font('Helvetica-Bold').fontSize(14).text('Overview')
  doc.moveDown(0.5)

  const kpis = [
    ['Total Cost', formatCost(overview.totalCost)],
    ['Total Tokens', formatTokens(overview.totalTokens)],
    ['Messages', overview.messageCount.toLocaleString()],
    ['Cache Hit', formatPercent(overview.cacheHitRate)],
    ['Projects', overview.activeProjects.toString()],
    ['Sessions', overview.activeSessions.toString()],
  ]
  const boxW = (doc.page.width - 48 * 2 - 10 * 2) / 3
  let bx = 48
  let by = doc.y
  kpis.forEach(([label, value], i) => {
    const col = i % 3
    const row = Math.floor(i / 3)
    const x = 48 + col * (boxW + 10)
    const y = by + row * 60
    doc.roundedRect(x, y, boxW, 50, 6).stroke('#e8e6dc')
    doc.fillColor(STONE).fontSize(8).font('Helvetica').text(label.toUpperCase(), x + 10, y + 8)
    doc.fillColor(TERRACOTTA).fontSize(14).font('Helvetica-Bold').text(value, x + 10, y + 22)
  })
  doc.y = by + Math.ceil(kpis.length / 3) * 60 + 20

  doc.fillColor(CHARCOAL).font('Helvetica-Bold').fontSize(14).text('Top Projects')
  doc.moveDown(0.5)
  doc.font('Helvetica').fontSize(10).fillColor(CHARCOAL)
  topProjects.forEach((p) => {
    doc.text(
      `${p.displayName}  —  ${p.sessionCount} sessions  —  ${formatCost(p.cost)}`,
      { continued: false },
    )
  })
  if (topProjects.length === 0) {
    doc.fillColor(STONE).text('No projects in this period.')
  }
  doc.moveDown(1)

  doc.fillColor(CHARCOAL).font('Helvetica-Bold').fontSize(14).text('Models')
  doc.moveDown(0.5)
  doc.font('Helvetica').fontSize(10).fillColor(CHARCOAL)
  models.forEach((m) => {
    doc.text(
      `${getModelDisplayName(m.model)}  —  ${m.messageCount} msgs  —  ${formatTokens(m.inputTokens + m.outputTokens)} in/out  —  ${formatCost(m.cost)}`,
    )
  })
  if (models.length === 0) doc.fillColor(STONE).text('No model usage.')
  doc.moveDown(1)

  doc.fillColor(CHARCOAL).font('Helvetica-Bold').fontSize(14).text('Daily Cost')
  doc.moveDown(0.5)
  if (daily.length > 0) {
    const maxCost = Math.max(...daily.map((d) => d.cost))
    const chartX = 48
    const chartY = doc.y
    const chartW = doc.page.width - 96
    const chartH = 140
    doc.rect(chartX, chartY, chartW, chartH).stroke('#e8e6dc')
    const barW = chartW / daily.length
    daily.forEach((d, i) => {
      const h = maxCost > 0 ? (d.cost / maxCost) * (chartH - 10) : 0
      doc.rect(chartX + i * barW + 1, chartY + chartH - h, Math.max(1, barW - 2), h).fill(TERRACOTTA)
    })
    doc.y = chartY + chartH + 8
    doc.fillColor(STONE).fontSize(8).font('Helvetica').text(
      `${daily.length} days · peak ${formatCost(maxCost)}`,
      chartX,
      doc.y,
    )
  } else {
    doc.fillColor(STONE).text('No daily data.')
  }

  const range = doc.bufferedPageRange()
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i)
    doc.fillColor(STONE).fontSize(8).font('Helvetica').text(
      `Page ${i + 1} of ${range.count}  ·  Claude Usage Dashboard`,
      48,
      doc.page.height - 32,
      { width: doc.page.width - 96, align: 'center' },
    )
  }

  doc.end()
  await done
  return Buffer.concat(chunks)
}
