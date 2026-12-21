import { attendanceReportValues, formatAttendanceDate, type AttendanceReportRow } from '../data/Attendance'
import type { Employee } from '../types/EmployeeTypes'

type AttendanceReportPreviewOptions = {
  rows: AttendanceReportRow[]
  employee: Employee
  startDate: string
  endDate: string
  downloadReport: () => Promise<void>
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

const columnHeaders = ['Emp ID', 'Emp Name', 'Department', 'Scan Date', 'Days', 'Clock In', 'Clock Out', 'Total OT', 'Total Working Hour']

function renderReportRow(reportRow: AttendanceReportRow, employee: Employee): string {
  const rowValues = [
    employee.id,
    employee.name,
    employee.department,
    ...attendanceReportValues(reportRow),
  ]

  return `<tr>${rowValues.map((rowValue, columnIndex) => `<td data-label="${columnHeaders[columnIndex]}" class="${columnIndex === 0 ? 'employee-id-cell' : ''}">${escapeHtml(rowValue)}</td>`).join('')}</tr>`
}

function renderReportTable(reportRows: AttendanceReportRow[], employee: Employee): string {
  if (reportRows.length === 0) {
    return '<p class="empty-report-message">No attendance records available for this period.</p>'
  }

  const headerHtml = columnHeaders.map((columnHeader) => `<th>${columnHeader}</th>`).join('')
  const rowsHtml = reportRows.map((reportRow) => renderReportRow(reportRow, employee)).join('')

  return `<div class="table-scroll"><table><thead><tr>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table></div>`
}

function buildPreviewDocument(options: AttendanceReportPreviewOptions): string {
  const formattedEmployeeName = escapeHtml(options.employee.name)
  const formattedDepartment = escapeHtml(options.employee.department)
  const reportTableHtml = renderReportTable(options.rows, options.employee)

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Attendance Summary Report</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; color: #172033; background: #fff; font-family: Arial, Helvetica, sans-serif; font-size: 12px; }
      .report-page { min-height: 100vh; padding: 24px 28px 32px; }
      .report-brand { display: flex; align-items: center; justify-content: center; min-height: 42px; margin-bottom: 14px; }
      .brand-lockup { display: flex; align-items: center; gap: 10px; }
      .brand-mark { display: grid; grid-template-columns: 6px 6px; grid-template-rows: 8px 8px; gap: 3px; width: 28px; height: 28px; padding: 6px; border-radius: 6px; background: #0d6efd; }
      .brand-mark span { display: block; background: #fff; }
      .brand-mark span:first-child { grid-row: 1 / span 2; }
      .brand-name { color: #1e3a8a; font-size: 17px; font-weight: 700; }
      .brand-company { margin-top: 3px; color: #667085; font-size: 9px; letter-spacing: .04em; text-transform: uppercase; }
      .report-strip { margin: 0 -28px 14px; padding: 8px 12px; background: #1713a3; color: #fff; font-size: 12px; font-weight: 700; text-align: center; }
      .report-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
      .report-actions button { height: 30px; padding: 0 14px; border: 1px solid #6b7280; border-radius: 3px; background: #f7f7f7; color: #172033; cursor: pointer; font-size: 12px; }
      .report-actions button:hover { background: #e5e7eb; }
      .report-actions button:disabled { cursor: wait; opacity: .65; }
      .table-scroll { overflow-x: auto; }
      table { width: 100%; min-width: 1050px; border-collapse: collapse; table-layout: fixed; }
      th, td { padding: 8px 7px; border: 1px solid #9ca3af; text-align: left; vertical-align: top; word-break: break-word; }
      th { background: #1e3a5f; color: #fff; font-size: 10px; text-transform: uppercase; }
      td { color: #172033; font-size: 11px; }
      .employee-id-cell { font-weight: 700; }
      .empty-report-message { padding: 24px; border: 1px solid #d1d5db; color: #667085; text-align: center; }
      @media screen and (max-width: 1110px) {
        .report-page { padding: 16px; }
        .report-strip { margin-left: -16px; margin-right: -16px; }
        .report-actions { justify-content: flex-start; }
        .report-actions button { min-height: 44px; flex: 1; }
        table, tbody, tr { display: block; min-width: 0; }
        thead { position: absolute; clip-path: inset(50%); width: 1px; overflow: hidden; }
        tr { margin: 12px 0; border: 1px solid #dfe7f1; border-radius: 6px; }
        td { display: grid; grid-template-columns: 42% minmax(0, 1fr); overflow-wrap: anywhere; border: 0; font-size: 13px; }
        td::before { content: attr(data-label); color: #64748b; font-weight: 600; }
      }
    </style>
  </head>
  <body>
    <main class="report-page">
      <header class="report-brand">
        <div class="brand-lockup">
          <div class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></div>
          <div><div class="brand-name">HRFlow</div><div class="brand-company">Management System</div></div>
        </div>
      </header>
      <div class="report-strip">Attendance Summary Report</div>
      <section aria-label="Attendance report details">
        <div><strong>Employee:</strong> ${formattedEmployeeName} &nbsp; <strong>Department:</strong> ${formattedDepartment} &nbsp; <strong>Period:</strong> ${formatAttendanceDate(options.startDate)} to ${formatAttendanceDate(options.endDate)}</div>
        ${reportTableHtml}
        <div class="report-actions"><button type="button" data-download-report>Download PDF</button><button type="button" data-close-report>Close</button></div>
      </section>
    </main>
  </body>
</html>`
}

export function openAttendanceReportPreview(previewWindow: Window, options: AttendanceReportPreviewOptions) {

  previewWindow.document.open()
  previewWindow.document.write(buildPreviewDocument(options))
  previewWindow.document.close()
  try {
    previewWindow.history.replaceState(null, '', `${window.location.origin}/attendance-report-preview`)
  } catch {
    // The preview still works when the browser does not allow the popup URL to change.
  }

  previewWindow.document.querySelector('[data-close-report]')?.addEventListener('click', () => previewWindow.close())
  previewWindow.document.querySelector<HTMLButtonElement>('[data-download-report]')?.addEventListener('click', async (event) => {
    const downloadButton = event.currentTarget as HTMLButtonElement
    downloadButton.disabled = true
    downloadButton.textContent = 'Preparing PDF...'
    try {
      await options.downloadReport()
      downloadButton.textContent = 'PDF downloaded'
    } catch {
      downloadButton.textContent = 'PDF failed. Try again'
    } finally {
      downloadButton.disabled = false
    }
  })

  previewWindow.focus()
  return previewWindow
}
