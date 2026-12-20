import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'

export type ReportPdfData = {
  title: string
  report: {
    columns: string[]
    rows: string[][]
  }
  period: string
  department: string
}

const pageWidth = 842
const pageHeight = 595
const margin = 34
const tableWidth = pageWidth - margin * 2
const navy = rgb(25 / 255, 55 / 255, 87 / 255)
const blue = rgb(30 / 255, 95 / 255, 151 / 255)
const ink = rgb(31 / 255, 44 / 255, 58 / 255)
const muted = rgb(94 / 255, 110 / 255, 127 / 255)
const grid = rgb(205 / 255, 214 / 255, 224 / 255)
const pale = rgb(244 / 255, 247 / 255, 250 / 255)

function safeText(value: string) {
  return value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202f]/g, ' ')
}

// Keep text selectable whenever Helvetica can represent it. For other scripts
// let the browser shape the entire cell with its local fallback fonts.
function reportText(pdf: PDFDocument, regular: PDFFont, bold: PDFFont) {
  const supported = new Set(regular.getCharacterSet())
  const encodable = (text: string) => Array.from(text).every(char => supported.has(char.codePointAt(0)!))
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  const scale = 4
  const style = (size: number, font: PDFFont) => (font === bold ? 'bold ' : '') + size * scale + 'px Arial, sans-serif'
  function measure(value: string) {
    const text = safeText(value)
    if (encodable(text)) return regular.widthOfTextAtSize(text, 7)
    context.font = style(7, regular)
    return context.measureText(text).width / scale
  }
  async function draw(page: PDFPage, value: string, x: number, y: number, width: number, size: number, font: PDFFont) {
    const text = safeText(value)
    if (encodable(text)) {
      page.drawText(fitText(text, font, size, width), { x, y, size, font, color: ink })
      return
    }
    context.font = style(size, font)
    canvas.width = Math.ceil(Math.min(width * scale, context.measureText(text).width + 2))
    canvas.height = Math.ceil(size * scale * 2)
    context.font = style(size, font)
    context.fillStyle = '#1f2c3a'
    context.fillText(text, 0, size * scale * 1.3, canvas.width)
    const image = await pdf.embedPng(canvas.toDataURL())
    page.drawImage(image, { x, y: y - size * 0.7, width: canvas.width / scale, height: canvas.height / scale })
  }
  return { measure, draw }
}

function drawCenteredText(page: PDFPage, value: string, font: PDFFont, size: number, y: number, color: ReturnType<typeof rgb>) {
  const text = safeText(value)
  const width = font.widthOfTextAtSize(text, size)
  page.drawText(text, { x: (pageWidth - width) / 2, y, size, font, color })
}

function fitText(value: string, font: PDFFont, size: number, width: number) {
  const text = safeText(value)
  if (font.widthOfTextAtSize(text, size) <= width) return text
  let shortened = text
  while (shortened.length > 3 && font.widthOfTextAtSize(shortened + '...', size) > width) shortened = shortened.slice(0, -1)
  return shortened.trimEnd() + '...'
}

function drawFooter(page: PDFPage, pageNumber: number, regularFont: PDFFont) {
  page.drawLine({ start: { x: margin, y: 28 }, end: { x: pageWidth - margin, y: 28 }, thickness: 0.6, color: grid })
  page.drawText('HRFlow Management System  |  Confidential', { x: margin, y: 16, size: 7, font: regularFont, color: muted })
  const pageText = `Page ${pageNumber}`
  page.drawText(pageText, { x: pageWidth - margin - regularFont.widthOfTextAtSize(pageText, 7), y: 16, size: 7, font: regularFont, color: muted })
}

function drawBrand(page: PDFPage, regularFont: PDFFont, boldFont: PDFFont) {
  page.drawRectangle({ x: margin, y: pageHeight - 68, width: 28, height: 28, color: blue })
  page.drawRectangle({ x: margin + 6, y: pageHeight - 62, width: 6, height: 16, color: rgb(1, 1, 1) })
  page.drawRectangle({ x: margin + 16, y: pageHeight - 53, width: 6, height: 7, color: rgb(1, 1, 1) })
  page.drawRectangle({ x: margin + 16, y: pageHeight - 62, width: 6, height: 7, color: rgb(1, 1, 1) })
  page.drawText('HRFlow', { x: margin + 38, y: pageHeight - 52, size: 14, font: boldFont, color: navy })
  page.drawText('MANAGEMENT SYSTEM', { x: margin + 38, y: pageHeight - 62, size: 6.5, font: regularFont, color: muted })
}

function drawTableHeader(page: PDFPage, topY: number, columns: string[], widths: number[], boldFont: PDFFont) {
  const rowHeight = 25
  let x = margin
  columns.forEach((column, index) => {
    page.drawRectangle({ x, y: topY - rowHeight, width: widths[index], height: rowHeight, color: navy, borderColor: navy, borderWidth: 0.5 })
    page.drawText(fitText(column.toUpperCase(), boldFont, 6.6, widths[index] - 10), { x: x + 5, y: topY - 16, size: 6.6, font: boldFont, color: rgb(1, 1, 1) })
    x += widths[index]
  })
  return topY - rowHeight
}

function calculateWidths(columns: string[], rows: string[][], measure: (value: string) => number) {
  const desired = columns.map((column, columnIndex) => {
    const values = [column, ...rows.slice(0, 12).map(row => row[columnIndex] || '')]
    const widest = Math.max(...values.map(measure))
    return Math.min(180, Math.max(58, widest + 16))
  })
  const scale = tableWidth / desired.reduce((sum, width) => sum + width, 0)
  return desired.map(width => width * scale)
}

async function drawRows(pdf: PDFDocument, page: PDFPage, report: ReportPdfData['report'], widths: number[], startY: number, regularFont: PDFFont, boldFont: PDFFont, text: ReturnType<typeof reportText>) {
  const rowHeight = 22
  let currentPage = page
  let currentY = startY
  let currentPageNumber = 1
  for (const [rowIndex, row] of report.rows.entries()) {
    if (currentY - rowHeight < 40) {
      drawFooter(currentPage, currentPageNumber, regularFont)
      currentPage = pdf.addPage([pageWidth, pageHeight])
      currentPageNumber += 1
      currentY = drawTableHeader(currentPage, pageHeight - 38, report.columns, widths, boldFont)
    }
    let x = margin
    for (const [columnIndex, value] of row.entries()) {
      currentPage.drawRectangle({
        x, y: currentY - rowHeight, width: widths[columnIndex], height: rowHeight,
        color: rowIndex % 2 ? pale : rgb(1, 1, 1), borderColor: grid, borderWidth: 0.45,
      })
      await text.draw(currentPage, value, x + 5, currentY - 15, widths[columnIndex] - 10, 7.1, columnIndex === 0 ? boldFont : regularFont)
      x += widths[columnIndex]
    }
    currentY -= rowHeight
  }
  drawFooter(currentPage, currentPageNumber, regularFont)
}

export async function openReportPdfPreview({ title, report, period, department }: ReportPdfData, previewWindow: Window) {
  const pdf = await PDFDocument.create()
  const regularFont = await pdf.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold)
  const text = reportText(pdf, regularFont, boldFont)
  const page = pdf.addPage([pageWidth, pageHeight])

  drawBrand(page, regularFont, boldFont)
  drawCenteredText(page, 'HRFLOW MANAGEMENT SYSTEM', regularFont, 8, pageHeight - 45, blue)
  drawCenteredText(page, title, boldFont, 18, pageHeight - 65, ink)
  page.drawLine({ start: { x: margin, y: pageHeight - 82 }, end: { x: pageWidth - margin, y: pageHeight - 82 }, thickness: 1.4, color: navy })

  const generated = new Intl.DateTimeFormat('en-MY', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date())
  page.drawText('REPORT DETAILS', { x: margin, y: pageHeight - 104, size: 7, font: boldFont, color: blue })
  page.drawText(`Period: ${safeText(period)}`, { x: margin, y: pageHeight - 119, size: 8, font: regularFont, color: ink })
  await text.draw(page, 'Department: ' + department, margin + 245, pageHeight - 119, 245, 8, regularFont)
  page.drawText(`Records: ${report.rows.length}`, { x: margin + 500, y: pageHeight - 119, size: 8, font: regularFont, color: ink })
  page.drawText(`Generated: ${generated}`, { x: pageWidth - margin - 168, y: pageHeight - 104, size: 7, font: regularFont, color: muted })

  const widths = calculateWidths(report.columns, report.rows, text.measure)
  const tableStart = drawTableHeader(page, pageHeight - 140, report.columns, widths, boldFont)
  if (!report.rows.length) {
    page.drawRectangle({ x: margin, y: tableStart - 42, width: tableWidth, height: 42, color: pale, borderColor: grid, borderWidth: 0.5 })
    const emptyMessage = 'No report data is available for the selected filters.'
    const emptyMessageWidth = regularFont.widthOfTextAtSize(emptyMessage, 8)
    page.drawText(emptyMessage, { x: margin + (tableWidth - emptyMessageWidth) / 2, y: tableStart - 25, size: 8, font: regularFont, color: muted })
    drawFooter(page, 1, regularFont)
  } else {
    await drawRows(pdf, page, report, widths, tableStart, regularFont, boldFont, text)
  }

  const pdfBytes = await pdf.save()
  const pdfBuffer = new ArrayBuffer(pdfBytes.byteLength)
  new Uint8Array(pdfBuffer).set(pdfBytes)
  const url = URL.createObjectURL(new Blob([pdfBuffer], { type: 'application/pdf' }))
  previewWindow.location.href = url
  previewWindow.focus()
  window.setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000)
}
