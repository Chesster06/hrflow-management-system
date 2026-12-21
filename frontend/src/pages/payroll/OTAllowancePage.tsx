import { DataTable } from '../../components/pages/DataTable'
import { Eye, Send, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { TimePicker } from '../../components/payroll/TimePicker'
import { pageDefinitions } from '../../config/PageDefinitions'
import { formatHours, formatRequestDate, useRequests } from './UseRequests'

function minutesSinceMidnight(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function OTAllowancePage() {
  const page = pageDefinitions['ot-allowance']
  const { records, submit, cancelRequest, feedback, busy, saving } = useRequests('overtime', 'history')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [validationError, setValidationError] = useState('')
  const [selectedRequest, setSelectedRequest] = useState<typeof records[number] | null>(null)
  const timesSelected = Boolean(startTime && endTime)
  const minutes = timesSelected ? minutesSinceMidnight(endTime) - minutesSinceMidnight(startTime) : 0

  useEffect(() => {
    if (!validationError) return
    const timeout = window.setTimeout(() => setValidationError(''), 6000)
    return () => window.clearTimeout(timeout)
  }, [validationError])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!timesSelected || minutes <= 0) {
      setValidationError(!timesSelected ? 'Select a start and end time.' : 'End time must be after start time on the same day.')
      return
    }
    setValidationError('')
    const form = event.currentTarget
    const formData = new FormData(form)
    const saved = await submit({
      workDate: String(formData.get('workDate')),
      startTime, endTime, reason: String(formData.get('remark')).trim(),
    })
    if (saved) {
      form.reset()
      setStartTime('')
      setEndTime('')
    }
  }

  return (
    <main className="page-content">
      <PageHeader eyebrow={page.eyebrow} title={page.title} description={page.description} />
      <div className="page-columns page-columns-single">
        <PagePanel title="Submit overtime" description="Record your own overtime hours for approval.">
          <form className="form-grid" onSubmit={handleSubmit} inert={saving}>
            <label className="form-field"><span>OT date</span><input className="form-input" type="date" name="workDate" required /></label>
            <TimePicker label="Start time" value={startTime} onChange={(value) => { setStartTime(value); setValidationError('') }} />
            <TimePicker label="End time" value={endTime} onChange={(value) => { setEndTime(value); setValidationError('') }} />
            <label className="form-field"><span>Remark</span><input className="form-input" name="remark" required maxLength={2000} placeholder="Remark for overtime" /></label>
            {validationError && <div className="app-toast app-toast-error" role="alert"><span>{validationError}</span></div>}
            {feedback}
            <div className="form-actions"><button className="primary-button" type="submit" disabled={busy}><Send size={16} /> Submit OT</button></div>
          </form>
        </PagePanel>

        <PagePanel title="OT history" description="Your recent overtime submissions and approvals.">
          <div className="table-wrapper">
            <DataTable className="data-table ot-history-table">
              <thead><tr><th>Date</th><th>Employee</th><th>OT hours</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {records.map((request) => (
                  <tr key={request.id}>
                    <td><strong>{formatRequestDate(request.workDate)}</strong></td>
                    <td>{request.employee}</td>
                    <td>{formatHours(request.minutes)} ({request.startTime} – {request.endTime})</td>
                    <td><StatusIndicator status={request.status} /></td>
                    <td>
                      <button className="approval-button reimbursement-view-button" type="button"
                        aria-label={`View details for overtime request ${request.id}`} onClick={() => setSelectedRequest(request)}>
                        <Eye size={14} /> View Details
                      </button>
                    </td>
                  </tr>
                ))}
                {!busy && !records.length && <tr><td className="table-empty-cell" colSpan={5}>No overtime records yet.</td></tr>}
              </tbody>
            </DataTable>
          </div>
        </PagePanel>
      </div>
      {selectedRequest && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedRequest(null)}>
          <section className="modal-card reimbursement-detail-card" role="dialog" aria-modal="true" aria-labelledby="ot-history-detail-title">
            <div className="modal-header">
              <div>
                <span className="eyebrow">OVERTIME REQUEST</span>
                <h2 id="ot-history-detail-title">OT details</h2>
                <p>Review your submitted overtime request.</p>
              </div>
              <button className="modal-close" type="button" aria-label="Close OT details" onClick={() => setSelectedRequest(null)}><X size={18} /></button>
            </div>
            <div className="reimbursement-detail-grid">
              <div><span>Employee</span><strong>{selectedRequest.employee}</strong></div>
              <div><span>Status</span><StatusIndicator status={selectedRequest.status} /></div>
              <div><span>OT date</span><strong>{formatRequestDate(selectedRequest.workDate)}</strong></div>
              <div><span>OT hours</span><strong>{formatHours(selectedRequest.minutes)} ({selectedRequest.startTime} – {selectedRequest.endTime})</strong></div>
              <div className="claim-description"><span>Remark</span><strong>{selectedRequest.reason}</strong></div>
            </div>
            <div className="modal-actions reimbursement-detail-actions">
              {selectedRequest.status === 'pending' && (
                <button className="approval-button approval-button-reject" type="button" disabled={busy}
                  onClick={async () => {
                    if (await cancelRequest(selectedRequest.id)) setSelectedRequest(null)
                  }}>
                  <X size={14} /> Cancel Request
                </button>
              )}
              <button className="outline-button" type="button" onClick={() => setSelectedRequest(null)}>Close</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
