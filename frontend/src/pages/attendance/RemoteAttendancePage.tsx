import { DataTable } from '../../components/pages/DataTable'
import { Eye, MapPin, Send, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { useAttendanceData } from './AttendanceData'
import { LoadingState } from '../../components/pages/LoadingState'
import { pageDefinitions } from '../../config/PageDefinitions'
import { formatAttendanceDate } from '../../data/Attendance'
import type { RemoteAttendanceRequest, RemoteAttendanceSubmission } from '../../data/RemoteAttendance'
import { formatMalaysiaTimestamp } from '../../utils/DateFormat'

export function RemoteAttendancePage() {
  const { data: requests, busy, loading, feedback, save } = useAttendanceData<RemoteAttendanceRequest[]>('/attendance/remote')
  const page = pageDefinitions['remote-attendance']
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selectedRequest, setSelectedRequest] = useState<RemoteAttendanceRequest | null>(null)

  const submitRemoteAttendance = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const remoteAttendanceForm = new FormData(form)

    const submission: RemoteAttendanceSubmission = {
      startDate: String(remoteAttendanceForm.get('startDate')),
      endDate: String(remoteAttendanceForm.get('endDate')),
      startTime: String(remoteAttendanceForm.get('startTime')),
      endTime: String(remoteAttendanceForm.get('endTime')),
      remark: String(remoteAttendanceForm.get('remark')).trim(),
    }

    if (!await save('/attendance/remote', 'POST', submission)) return
    form.reset()
    setStartDate('')
    setEndDate('')
  }

  return (
    <main className="page-content">
      <PageHeader title={page.title} description={page.description} />
      {feedback}
      <div className="page-columns page-columns-single">
        <PagePanel title="Submit remote attendance" description="Use this request when you need to clock in outside the office area.">
          <form className="form-grid" onSubmit={submitRemoteAttendance}>
            <label className="form-field"><span>Date From</span><input className="form-input" name="startDate" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required /></label>
            <label className="form-field"><span>Date To</span><input className="form-input" name="endDate" type="date" min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} required /></label>
            <label className="form-field"><span>Time From</span><input className="form-input" name="startTime" type="time" required /></label>
            <label className="form-field"><span>Time To</span><input className="form-input" name="endTime" type="time" required /></label>
            <label className="form-field form-field-full"><span>Remark</span><textarea className="form-input form-textarea" name="remark" maxLength={2000} placeholder="Explain why you need to clock in outside the office" required /></label>
            <div className="form-actions form-field-full"><button className="primary-button" type="submit" disabled={busy}><Send size={16} /> Submit remote attendance</button></div>
          </form>
        </PagePanel>

        <PagePanel title="Remote attendance history" description="Review your submitted remote attendance requests and their status.">
          {loading ? <LoadingState /> : requests && (requests.length > 0 ? (
            <div className="table-wrapper">
              <DataTable className="data-table remote-attendance-table">
                <thead><tr><th>Date</th><th>Time</th><th>Remark</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>{requests.map((request) => <tr key={request.id}>
                  <td><strong>{formatAttendanceDate(request.startDate)} to {formatAttendanceDate(request.endDate)}</strong></td>
                  <td>{request.startTime} - {request.endTime}</td>
                  <td>{request.remark}</td>
                  <td><StatusIndicator status={request.status} /></td>
                  <td><button className="approval-button reimbursement-view-button" type="button"
                    aria-label={`View details for remote attendance ${request.id}`} onClick={() => setSelectedRequest(request)}>
                    <Eye size={14} /> View Details
                  </button></td>
                </tr>)}</tbody>
              </DataTable>
            </div>
          ) : (
            <div className="remote-attendance-empty-state"><MapPin size={18} /><span>No remote attendance requests yet.</span></div>
          ))}
        </PagePanel>
      </div>
      {selectedRequest && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedRequest(null)}>
          <section className="modal-card remote-attendance-detail-card" role="dialog" aria-modal="true" aria-labelledby="remote-attendance-detail-title">
            <div className="modal-header">
              <div>
                <span className="eyebrow">REMOTE ATTENDANCE</span>
                <h2 id="remote-attendance-detail-title">Remote attendance details</h2>
                <p>Review the complete remote attendance request and its approval status.</p>
              </div>
              <button className="modal-close" type="button" aria-label="Close remote attendance details" onClick={() => setSelectedRequest(null)}><X size={18} /></button>
            </div>
            <div className="remote-attendance-detail-grid">
              <div><span>Date from</span><strong>{formatAttendanceDate(selectedRequest.startDate)}</strong></div>
              <div><span>Date to</span><strong>{formatAttendanceDate(selectedRequest.endDate)}</strong></div>
              <div><span>Time from</span><strong>{selectedRequest.startTime}</strong></div>
              <div><span>Time to</span><strong>{selectedRequest.endTime}</strong></div>
              <div><span>Status</span><StatusIndicator status={selectedRequest.status} /></div>
              <div><span>Submitted</span><strong>{formatMalaysiaTimestamp(selectedRequest.createdAt)}</strong></div>
              <div><span>Reviewer</span><strong>{selectedRequest.reviewerId || 'Pending assignment'}</strong></div>
              {selectedRequest.decidedAt && <div><span>Decision time (MYT)</span><strong>{formatMalaysiaTimestamp(selectedRequest.decidedAt)}</strong></div>}
              <div className="remote-attendance-detail-full"><span>Remark</span><strong>{selectedRequest.remark}</strong></div>
            </div>
            <div className="modal-actions">
              {selectedRequest.status === 'pending' && (
                <button className="approval-button approval-button-reject" type="button" disabled={busy}
                  onClick={async () => {
                    if (await save('/attendance/remote/' + encodeURIComponent(selectedRequest.id) + '/cancel', 'POST', {})) {
                      setSelectedRequest(null)
                    }
                  }}>
                  <X size={14} /> Cancel request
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
