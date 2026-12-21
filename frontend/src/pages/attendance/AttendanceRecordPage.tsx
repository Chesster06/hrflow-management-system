import { Download, FileText, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { BrandLogo } from '../../components/layout/BrandLogo'
import { PageHeader } from '../../components/pages/PageLayout'
import { api } from '../../api/Api'
import { attendanceError } from './AttendanceData'
import { formatAttendanceDate, formatAttendanceDateValue, getWeekStart, type AttendanceReportRow } from '../../data/Attendance'
import type { Employee } from '../../types/EmployeeTypes'
import { openAttendanceReportPreview } from '../../utils/AttendancePreview'
import { AttendanceReportTable } from './AttendanceReportTable'

async function downloadAttendanceReportPdf(rows: AttendanceReportRow[], employee: Employee, start: string, end: string) {
  const pdf = await import('../../utils/AttendancePdf')
  await pdf.downloadAttendanceReportPdf(rows, employee, start, end)
}

type AttendanceReportCardProps = {
  rows: AttendanceReportRow[]
  employee: Employee
  startDate: string
  endDate: string
  headerAction?: ReactNode
}

function AttendanceReportCard({ rows, employee, startDate, endDate, headerAction }: AttendanceReportCardProps) {
  return (
    <section className="attendance-summary-report" aria-labelledby="attendance-summary-report-title">
      <header className="attendance-report-heading">
        <div className="attendance-report-logo">
          <BrandLogo />
          <div><strong>HRFlow</strong><span>Management System</span></div>
        </div>
        <div className="attendance-report-title-block">
          <span>HRFLOW MANAGEMENT SYSTEM</span>
          <h2 id="attendance-summary-report-title">Attendance Summary Report</h2>
        </div>
        {headerAction ?? <div aria-hidden="true" />}
      </header>
      <div className="attendance-report-period">
        <div><span>Employee</span><strong>{employee.name}</strong></div>
        <div><span>Report period</span><strong>{formatAttendanceDate(startDate)} to {formatAttendanceDate(endDate)}</strong></div>
      </div>
      <AttendanceReportTable rows={rows} employee={employee} emptyMessage="No attendance records available for this period." />
    </section>
  )
}

export function AttendanceRecordPage({ employee }: { employee: Employee }) {
  const currentDate = formatAttendanceDateValue(new Date())
  const [startDate, setStartDate] = useState(() => getWeekStart(currentDate))
  const [endDate, setEndDate] = useState(currentDate)
  const [rows, setRows] = useState<AttendanceReportRow[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const popup = useRef<Window | null>(null)
  const hasValidDateRange = startDate !== '' && endDate !== '' && startDate <= endDate
  useEffect(() => () => { popup.current?.close() }, [])

  const downloadPreviewedReport = async () => {
    if (!rows) return
    setDownloading(true)
    setError('')
    try {
      await downloadAttendanceReportPdf(rows, employee, startDate, endDate)
    } catch {
      setError('Could not generate the PDF. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  const submitAttendanceReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!hasValidDateRange || loading) return
    setError('')
    setRows(null)
    setLoading(true)
    // Open during the click so browsers allow the preview while its data loads.
    popup.current?.close()
    const previewWindow = window.open('', '_blank', window.innerWidth <= 1024
      ? undefined : 'popup=yes,width=1220,height=760,resizable=yes,scrollbars=yes')
    popup.current = previewWindow
    try {
      if (previewWindow) previewWindow.document.body.textContent = 'Loading attendance report…'
      const query = new URLSearchParams({ startDate, endDate })
      const attendanceRows = await api<AttendanceReportRow[]>('/attendance/report?' + query)
      if (!previewWindow || previewWindow.closed) {
        setRows(attendanceRows)
      } else {
        openAttendanceReportPreview(previewWindow, {
          rows: attendanceRows, employee, startDate, endDate,
          downloadReport: () => downloadAttendanceReportPdf(attendanceRows, employee, startDate, endDate),
        })
      }
    } catch (error) {
      previewWindow?.close()
      setError(attendanceError(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page-content">
      <PageHeader eyebrow="ATTENDANCE" title="Attendance Record" description="Set the attendance period and preview the attendance report." />
      <section className="attendance-report-screen-card">
        <form className="attendance-report-controls" onSubmit={submitAttendanceReport}>
          <label className="form-field"><span>Date From</span><input className="form-input" name="recordStartDate" type="date" required disabled={loading} value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
          <label className="form-field"><span>Date To</span><input className="form-input" name="recordEndDate" type="date" required disabled={loading} min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
          <button className="primary-button" type="submit" aria-label="Generate attendance report" disabled={loading || !hasValidDateRange}><FileText size={15} /> Generate report</button>
        </form>
      </section>
      {!rows && error && <p role="alert">{error}</p>}
      {rows && <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setRows(null)}>
        <section className="modal-card attendance-report-preview-card" role="dialog" aria-modal="true" aria-labelledby="attendance-summary-report-title">
          <AttendanceReportCard
            rows={rows}
            employee={employee}
            startDate={startDate}
            endDate={endDate}
            headerAction={<button className="modal-close" type="button" aria-label="Close attendance report preview" onClick={() => setRows(null)}><X size={18} /></button>}
          />
          {error && <p role="alert">{error}</p>}
          <div className="modal-actions attendance-report-preview-actions">
            <button className="outline-button" type="button" onClick={() => setRows(null)}>Close</button>
            <button className="primary-button" type="button" aria-label="Download attendance report PDF" onClick={downloadPreviewedReport} disabled={downloading}><Download size={15} /> {downloading ? 'Preparing PDF...' : 'Download PDF'}</button>
          </div>
        </section>
      </div>}
    </main>
  )
}
