import { DataTable } from '../../components/pages/DataTable'
import { Download, Filter } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../api/Api'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'
import { formatTimestamp } from '../../data/Employees'
import { ManagementError, useManagementAction } from './ManagementAction'

type AuditEntry = {
  id: number
  employeeId: string
  employeeName: string
  createdAt: string
  action: string
  module: string
  targetId: string
  ip: string
}

type AuditResult = {
  entries: AuditEntry[]
  modules: string[]
  nextBefore: number | null
}

type Filters = { search: string; module: string }

function queryLog(filters: Filters, before?: number, limit = 50) {
  const query = new URLSearchParams(filters)
  if (before) query.set('before', String(before))
  query.set('limit', String(limit))
  return api<AuditResult>('/audit-log?' + query)
}

function csvCell(value: string) {
  // Keep text entered by employees from being interpreted as spreadsheet formulas.
  const text = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" + value : value
  return '"' + text.replaceAll('"', '""') + '"'
}

async function exportLog(filters: Filters) {
  const lines = ['Date and time (MYT),Employee ID,User,Action,Target,Module,IP address']
  let before: number | undefined
  do {
    const auditPage = await queryLog(filters, before, 500)
    for (const auditEntry of auditPage.entries) {
      lines.push([
        formatTimestamp(auditEntry.createdAt), auditEntry.employeeId, auditEntry.employeeName,
        auditEntry.action, auditEntry.targetId, auditEntry.module, auditEntry.ip,
      ].map(csvCell).join(','))
    }
    before = auditPage.nextBefore ?? undefined
  } while (before)

  const file = new Blob(['\ufeff', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'HRFlow-Audit.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export function AuditTrailPage() {
  const [filters, setFilters] = useState<Filters>({ search: '', module: '' })
  const [auditLog, setAuditLog] = useState<AuditResult>({ entries: [], modules: [], nextBefore: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const action = useManagementAction()
  const busy = loading || action.busy

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    queryLog(filters)
      .then(auditPage => { if (!cancelled) setAuditLog(auditPage) })
      .catch(reason => {
        if (cancelled) return
        setError(reason.message)
        setAuditLog(previousAuditLog => ({ ...previousAuditLog, entries: [], nextBefore: null }))
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [filters])

  const filter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    action.clearError()
    setFilters({ search: String(fields.get('search')), module: String(fields.get('module')) })
  }

  const loadMore = async () => {
    if (!auditLog.nextBefore) return
    const nextAuditPage = await queryLog(filters, auditLog.nextBefore)
    setAuditLog({ ...nextAuditPage, entries: [...auditLog.entries, ...nextAuditPage.entries] })
  }

  return (
    <main className="page-content">
      <PageHeader {...pageDefinitions['audit-trail']}
        actions={<button className="outline-button" type="button" disabled={busy || !auditLog.entries.length}
          onClick={() => action.run(() => exportLog(filters))}><Download size={16} /> Export log</button>} />
      <PagePanel title="Activity history" description="Track important actions performed in the system.">
        <form className="filter-bar" onSubmit={filter}>
          <label className="filter-field">
            <span>Search activity</span>
            <input name="search" className="form-input" placeholder="User, target or action" maxLength={160} />
          </label>
          <label className="filter-field">
            <span>Module</span>
            <select name="module" className="form-input" defaultValue="">
              <option value="">All modules</option>
              {auditLog.modules.map(moduleName => <option key={moduleName}>{moduleName}</option>)}
            </select>
          </label>
          <button className="outline-button filter-button" type="submit" disabled={busy}><Filter size={16} /> Filter</button>
        </form>
        <ManagementError error={error || action.error} />
        <div className="table-wrapper">
          <DataTable className="data-table">
            <thead><tr><th>Date and time (MYT)</th><th>User</th><th>Action</th><th>Target</th><th>Module</th><th>IP address</th></tr></thead>
            <tbody>
              {loading ? <tr><td className="table-empty-cell" colSpan={6}>Loading audit activity…</td></tr> :
                auditLog.entries.map(auditEntry => (
                  <tr key={auditEntry.id}>
                    <td>{formatTimestamp(auditEntry.createdAt)}</td>
                    <td>{auditEntry.employeeName} ({auditEntry.employeeId})</td>
                    <td>{auditEntry.action}</td>
                    <td>{auditEntry.targetId}</td>
                    <td>{auditEntry.module}</td>
                    <td>{auditEntry.ip}</td>
                  </tr>
                ))}
              {!loading && !error && !auditLog.entries.length && <tr><td className="table-empty-cell" colSpan={6}>No matching audit activity.</td></tr>}
            </tbody>
          </DataTable>
        </div>
        {auditLog.nextBefore && (
          <div className="form-actions">
            <button className="outline-button" type="button" disabled={busy} onClick={() => action.run(loadMore)}>Load more</button>
          </div>
        )}
      </PagePanel>
    </main>
  )
}
