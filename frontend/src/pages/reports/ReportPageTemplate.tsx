import { DataTable } from '../../components/pages/DataTable'
import { BarChart3, Building2, CalendarRange, FileDown, Filter, Rows3 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useResource } from '../../api/UseResource'
import { PageHeader, PagePanel, SummaryCard } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { ReportPageKey } from '../../types/PageTypes'

type Report = {
  page: ReportPageKey
  filters: { from?: string; to?: string; departmentId: string }
  columns: string[]
  rows: string[][]
  departments: { id: string; name: string }[]
}

const descriptions: Record<ReportPageKey, string> = {
  'employee-report': 'Filter employees by join date and current department.',
  'attendance-report': 'Count recorded scans and distinct days with scans for each department.',
  'leave-report': 'Include requests that overlap the selected dates. Approved days count calendar days within the range.',
  'payroll-report': 'Totals are marked incomplete when any payslip in the selected months is missing amounts.',
  'overtime-report': 'Summarise overtime requests and approved hours by department for the selected period.',
  'reimbursement-report': 'Summarise reimbursement claims, decisions and approved expenses by department.',
}

export function ReportPageTemplate({ pageKey }: { pageKey: ReportPageKey }) {
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const { data: report, error, reload } = useResource<Report>('/reports/' + pageKey + query)

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const queryParameters = new URLSearchParams()
    fields.forEach((value, key) => { if (value) queryParameters.set(key, String(value)) })
    const next = queryParameters.size ? '?' + queryParameters : ''
    if (next === query) reload()
    else setQuery(next)
  }

  function resetFilters() {
    setDepartment('')
    setFrom('')
    setTo('')
    if (query) setQuery('')
    else reload()
  }

  const applied = report?.filters
  const filtersChanged = report && (report.page !== pageKey || (applied?.from ?? '') !== from
    || (applied?.to ?? '') !== to || applied?.departmentId !== department)
  const reportPeriod = !applied ? '—' : !applied.from && !applied.to ? 'All available dates'
    : `${applied.from || 'Start'} — ${applied.to || 'End'}`
  const groupingLabel = pageKey === 'employee-report' ? 'Employees' : pageKey === 'leave-report' ? 'Leave types' : 'Departments'
  const selectedDepartmentName = applied?.departmentId
    ? report?.departments.find(reportDepartment => reportDepartment.id === applied.departmentId)?.name || 'Unknown department'
    : 'All departments'

  async function exportPdf() {
    if (!report || filtersChanged || exporting) return
    setExportError('')
    const previewWindow = window.open('', '_blank', window.innerWidth <= 1024
      ? undefined : 'popup=yes,width=1180,height=800,resizable=yes,scrollbars=yes')
    if (!previewWindow) {
      setExportError('Allow pop-ups to open the PDF preview.')
      return
    }
    previewWindow.document.write('<!doctype html><title>Preparing report preview</title><body style="font-family:Arial,sans-serif;padding:32px;color:#20354b">Preparing PDF preview...</body>')
    previewWindow.document.close()
    setExporting(true)
    try {
      const { openReportPdfPreview } = await import('../../utils/ReportPdf')
      await openReportPdfPreview({
        title: pageDefinitions[pageKey].title,
        report,
        period: reportPeriod,
        department: selectedDepartmentName,
      }, previewWindow)
    } catch {
      previewWindow.close()
      setExportError('Unable to prepare the PDF preview. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="page-content report-page">
      <PageHeader {...pageDefinitions[pageKey]}
        actions={<div className="report-heading-actions">
          <button className="primary-button report-export-button" disabled={!report || filtersChanged || exporting} onClick={exportPdf} type="button"><FileDown size={16} /> {exporting ? 'Preparing preview...' : 'Preview & Print PDF'}</button>
        </div>}
      />
      {exportError && <p className="report-export-error" role="alert">{exportError}</p>}
      <div className="report-summary-grid">
        <SummaryCard label="Rows returned" value={report ? String(report.rows.length) : '—'} detail="Grouped report results" />
        <SummaryCard label={groupingLabel} value={report ? String(report.rows.length) : '—'} detail="Included in this view" />
        <SummaryCard label="Report period" value={reportPeriod} detail="Applied date range" />
        <SummaryCard label="Columns" value={report ? String(report.columns.length) : '—'} detail="Available data points" />
      </div>
      <div className="report-panel-stack">
        <PagePanel title="Report filters" description={filtersChanged ? 'Apply your changes to update the table and enable PDF preview.' : 'Use the filters to narrow the report before exporting it.'}>
          <form className="report-filter-bar" onSubmit={applyFilters}>
            <label className="report-filter-field"><span><CalendarRange size={13} /> From</span><input name="from" className="form-input" type="date" value={from} onChange={event => setFrom(event.target.value)} /></label>
            <label className="report-filter-field"><span><CalendarRange size={13} /> To</span><input name="to" className="form-input" type="date" min={from} value={to} onChange={event => setTo(event.target.value)} /></label>
            <label className="report-filter-field report-filter-department"><span><Building2 size={13} /> Department</span>
              <select name="departmentId" className="form-input" value={department} onChange={event => setDepartment(event.target.value)}>
                <option value="">All departments</option>
                {report?.departments.map(reportDepartment => <option key={reportDepartment.id} value={reportDepartment.id}>{reportDepartment.name}</option>)}
              </select>
            </label>
            <div className="report-filter-actions">
              <button className="primary-button" type="submit"><Filter size={15} /> Apply filters</button>
              <button className="outline-button" type="button" onClick={resetFilters}>Reset</button>
            </div>
          </form>
        </PagePanel>
        <PagePanel title="Report data" description={descriptions[pageKey]} actions={<span className="report-table-label"><Rows3 size={14} /> {report?.rows.length ?? 0} {groupingLabel.toLowerCase()}</span>}>
          {!report ? <div className="table-empty-cell report-loading" role="status"><BarChart3 size={20} />{error || 'Loading…'}</div> :
            <div className="table-wrapper report-table-wrapper">
              <DataTable className="data-table report-data-table">
                <thead><tr>{report.columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
                <tbody>{report.rows.length ? report.rows.map(row => (
                  <tr key={row[0]}>{row.map((cell, index) => <td key={report.columns[index]}>{index === 0 ? <strong>{cell}</strong> : cell}</td>)}</tr>
                )) : <tr><td className="table-empty-cell" colSpan={report.columns.length}>No report data is available for the selected filters.</td></tr>}</tbody>
              </DataTable>
            </div>
          }
        </PagePanel>
      </div>
    </main>
  )
}
