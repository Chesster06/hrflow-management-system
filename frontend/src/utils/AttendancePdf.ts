import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from 'pdf-lib'
import { attendanceReportValues, formatAttendanceDate, type AttendanceReportRow } from '../data/Attendance'
import type { Employee } from '../types/EmployeeTypes'

const reportPageWidth = 842
const reportPageHeight = 595
const reportMargin = 28
const reportTableWidths = [54, 82, 98, 78, 64, 90, 90, 60, 170]
const reportTableWidth = reportTableWidths.reduce((totalWidth, columnWidth) => totalWidth + columnWidth, 0)
const reportHeaderColor = rgb(30 / 255, 58 / 255, 95 / 255)
const reportTextColor = rgb(30 / 255, 41 / 255, 59 / 255)
const reportMutedColor = rgb(71 / 255, 85 / 255, 105 / 255)
const reportLineColor = rgb(148 / 255, 163 / 255, 184 / 255)

function drawCenteredText(page: PDFPage, text: string, font: PDFFont, size: number, y: number, color = reportTextColor) {
  const textWidth = font.widthOfTextAtSize(text, size)
  page.drawText(text, { x: (reportPageWidth - textWidth) / 2, y, size, font, color })
}

function drawReportLogo(page: PDFPage, regularFont: PDFFont, boldFont: PDFFont) {
  const logoX = reportMargin
  const logoY = reportPageHeight - 60
  page.drawRectangle({ x: logoX, y: logoY, width: 28, height: 28, color: rgb(13 / 255, 110 / 255, 253 / 255) })
  page.drawRectangle({ x: logoX + 6, y: logoY + 6, width: 6, height: 16, color: rgb(1, 1, 1) })
  page.drawRectangle({ x: logoX + 16, y: logoY + 15, width: 6, height: 7, color: rgb(1, 1, 1) })
  page.drawRectangle({ x: logoX + 16, y: logoY + 6, width: 6, height: 7, color: rgb(1, 1, 1) })
  page.drawText('HRFlow', { x: logoX + 38, y: logoY + 15, size: 14, font: boldFont, color: reportHeaderColor })
  page.drawText('MANAGEMENT SYSTEM', { x: logoX + 38, y: logoY + 5, size: 6.5, font: regularFont, color: reportMutedColor })
}

function drawReportHeading(page: PDFPage, regularFont: PDFFont, boldFont: PDFFont) {
  drawReportLogo(page, regularFont, boldFont)
  drawCenteredText(page, 'HRFLOW MANAGEMENT SYSTEM', regularFont, 8, reportPageHeight - 43, rgb(13 / 255, 110 / 255, 253 / 255))
  drawCenteredText(page, 'Attendance Summary Report', boldFont, 18, reportPageHeight - 64)
  page.drawLine({ start: { x: reportMargin, y: reportPageHeight - 80 }, end: { x: reportPageWidth - reportMargin, y: reportPageHeight - 80 }, thickness: 1.5, color: reportHeaderColor })
}

function drawReportMeta(page: PDFPage, employee: Employee, startDate: string, endDate: string, regularFont: PDFFont, boldFont: PDFFont) {
  const metaY = reportPageHeight - 105
  page.drawText('Employee', { x: reportMargin, y: metaY, size: 7, font: regularFont, color: reportMutedColor })
  page.drawText(employee.name, { x: reportMargin, y: metaY - 13, size: 9, font: boldFont, color: reportTextColor })
  page.drawText('Report period', { x: reportMargin + 380, y: metaY, size: 7, font: regularFont, color: reportMutedColor })
  page.drawText(`${formatAttendanceDate(startDate)} to ${formatAttendanceDate(endDate)}`, { x: reportMargin + 380, y: metaY - 13, size: 9, font: boldFont, color: reportTextColor })
}

function drawTableHeader(page: PDFPage, topY: number, regularFont: PDFFont): number {
  const headerHeight = 24
  const columnHeaders = ['Emp ID', 'Emp Name', 'Department', 'Scan Date', 'Days', 'Clock In', 'Clock Out', 'Total OT', 'Total Working Hour']
  let currentX = reportMargin
  columnHeaders.forEach((columnHeader, columnIndex) => {
    const columnWidth = reportTableWidths[columnIndex]
    page.drawRectangle({ x: currentX, y: topY - headerHeight, width: columnWidth, height: headerHeight, color: reportHeaderColor, borderColor: reportHeaderColor, borderWidth: 0.5 })
    page.drawText(columnHeader, { x: currentX + 5, y: topY - 16, size: 6.6, font: regularFont, color: rgb(1, 1, 1) })
    currentX += columnWidth
  })
  return topY - headerHeight
}

function drawReportRows(pdfDocument: PDFDocument, page: PDFPage, reportRows: AttendanceReportRow[], employee: Employee, startY: number, regularFont: PDFFont, boldFont: PDFFont): PDFPage {
  let currentPage = page
  let currentY = startY
  const rowHeight = 24

  reportRows.forEach((reportRow) => {
    if (currentY - rowHeight < reportMargin) {
      currentPage = pdfDocument.addPage([reportPageWidth, reportPageHeight])
      currentY = drawTableHeader(currentPage, reportPageHeight - reportMargin, regularFont)
    }

    const rowValues = [
      employee.id,
      employee.name,
      employee.department,
      ...attendanceReportValues(reportRow),
    ]
    let currentX = reportMargin
    rowValues.forEach((rowValue, columnIndex) => {
      const columnWidth = reportTableWidths[columnIndex]
      currentPage.drawRectangle({ x: currentX, y: currentY - rowHeight, width: columnWidth, height: rowHeight, borderColor: reportLineColor, borderWidth: 0.5 })
      currentPage.drawText(rowValue, { x: currentX + 5, y: currentY - 16, size: 7.1, font: columnIndex === 0 ? boldFont : regularFont, color: reportTextColor })
      currentX += columnWidth
    })
    currentY -= rowHeight
  })

  return currentPage
}

export async function downloadAttendanceReportPdf(reportRows: AttendanceReportRow[], employee: Employee, startDate: string, endDate: string) {
  const pdfDocument = await PDFDocument.create()
  const regularFont = await pdfDocument.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdfDocument.embedFont(StandardFonts.HelveticaBold)
  const reportPage = pdfDocument.addPage([reportPageWidth, reportPageHeight])

  drawReportHeading(reportPage, regularFont, boldFont)
  drawReportMeta(reportPage, employee, startDate, endDate, regularFont, boldFont)
  const tableStartY = drawTableHeader(reportPage, reportPageHeight - 132, regularFont)
  drawReportRows(pdfDocument, reportPage, reportRows, employee, tableStartY, regularFont, boldFont)

  const pdfBytes = await pdfDocument.save()
  const pdfBuffer = new ArrayBuffer(pdfBytes.byteLength)
  new Uint8Array(pdfBuffer).set(pdfBytes)
  const pdfBlob = new Blob([pdfBuffer], { type: 'application/pdf' })
  const pdfUrl = URL.createObjectURL(pdfBlob)
  const downloadLink = document.createElement('a')
  const downloadFileName = `Attendance_Summary_Report_${startDate}_${endDate}.pdf`
  downloadLink.href = pdfUrl
  downloadLink.download = downloadFileName
  downloadLink.click()
  window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 0)
}
