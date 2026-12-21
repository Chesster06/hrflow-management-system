import { DataTable } from '../../components/pages/DataTable'
import { Eye, Send, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { ClaimAttachments } from '../../components/payroll/ClaimAttachments'
import { pageDefinitions } from '../../config/PageDefinitions'
import { leaveTypeDefinitions, type LeaveRequest, type LeaveType } from '../../config/LeaveTypes'
import { allowedAttachmentTypes, attachmentHint, selectedFiles } from '../../utils/FileAttachments'
import { formatRequestDate, useRequests } from '../payroll/UseRequests'

export function LeaveRequestPage({ leaveType }: { leaveType: LeaveType }) {
  const page = pageDefinitions[leaveType]
  const definition = leaveTypeDefinitions[leaveType]
  const [startDate, setStartDate] = useState('')
  const { records, submit, cancelLeave, feedback, busy, saving } = useRequests('leave', 'history')
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null)
  const ownRequests = records.filter((request) => request.leaveType === leaveType)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const saved = await submit({
      leaveType, startDate,
      endDate: String(formData.get('endDate')),
      reason: String(formData.get('reason')).trim(),
      attachments: selectedFiles(formData, 'attachments'),
    })
    if (saved) {
      form.reset()
      setStartDate('')
    }
  }

  return (
    <main className="page-content">
      <PageHeader eyebrow={page.eyebrow} title={page.title} description={page.description} />
      <div className="page-columns page-columns-single">
        <PagePanel title={`Request ${definition.label}`} description={definition.panelDescription}>
          <form className="form-grid form-grid-single" onSubmit={handleSubmit}>
            <label className="form-field">
              <span>Start date</span>
              <input className="form-input" name="startDate" type="date" value={startDate}
                onChange={(event) => setStartDate(event.target.value)} disabled={saving} required />
            </label>
            <label className="form-field">
              <span>End date</span>
              <input className="form-input" name="endDate" type="date" min={startDate} disabled={saving} required />
            </label>
            <label className="form-field">
              <span>Reason</span>
              <textarea className="form-input form-textarea" name="reason" maxLength={2000} placeholder="Reason for leave" disabled={saving} required />
            </label>
            <label className="form-field">
              <span>Attachment</span>
              <input className="form-input" name="attachments" type="file" accept={allowedAttachmentTypes} disabled={saving} multiple />
              <small className="form-helper">{attachmentHint}</small>
            </label>
            {feedback}
            <div className="form-actions"><button className="primary-button" type="submit" disabled={busy}><Send size={16} /> Submit leave</button></div>
          </form>
        </PagePanel>

        <PagePanel title={`${definition.label} history`} description="Your leave requests and approval status.">
          <div className="table-wrapper">
            <DataTable className="data-table leave-history-table">
              <thead><tr><th>Start date</th><th>End date</th><th>Days</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {ownRequests.map((request) => (
                  <tr key={request.id}>
                    <td><strong>{formatRequestDate(request.startDate)}</strong></td>
                    <td>{formatRequestDate(request.endDate)}</td>
                    <td>{request.days}</td>
                    <td><span className="leave-history-reason" title={request.reason}>{request.reason}</span></td>
                    <td><StatusIndicator status={request.status} /></td>
                    <td>
                      <div className="leave-history-actions">
                        <button className="approval-button leave-view-button" type="button"
                          aria-label={'View details for leave ' + request.id} onClick={() => setSelectedRequest(request)}>
                          <Eye size={14} /> View Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!busy && !ownRequests.length && <tr><td colSpan={6} className="table-empty-cell">No leave requests yet.</td></tr>}
              </tbody>
            </DataTable>
          </div>
        </PagePanel>
      </div>
      {selectedRequest && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedRequest(null)}>
          <section className="modal-card leave-detail-card" role="dialog" aria-modal="true" aria-labelledby="leave-history-detail-title">
            <div className="modal-header">
              <div>
                <span className="eyebrow">LEAVE REQUEST</span>
                <h2 id="leave-history-detail-title">Leave details</h2>
                <p>Review your submitted leave request and supporting documents.</p>
              </div>
              <button className="modal-close" type="button" aria-label="Close leave details" onClick={() => setSelectedRequest(null)}><X size={18} /></button>
            </div>
            <div className="leave-detail-grid">
              <div><span>Leave type</span><strong>{definition.label}</strong></div>
              <div><span>Status</span><StatusIndicator status={selectedRequest.status} /></div>
              <div><span>Start date</span><strong>{formatRequestDate(selectedRequest.startDate)}</strong></div>
              <div><span>End date</span><strong>{formatRequestDate(selectedRequest.endDate)}</strong></div>
              <div><span>Duration</span><strong>{selectedRequest.days} {selectedRequest.days === 1 ? 'day' : 'days'}</strong></div>
              <div><span>Submitted</span><strong>{formatRequestDate(selectedRequest.createdAt.slice(0, 10))}</strong></div>
              <div className="leave-detail-full"><span>Reason</span><strong>{selectedRequest.reason}</strong></div>
            </div>
            <ClaimAttachments attachments={selectedRequest.attachments} employee={selectedRequest.employee} />
            <div className="modal-actions">
              {selectedRequest.status === 'pending' && (
                <button className="approval-button approval-button-reject" type="button" disabled={busy}
                  onClick={async () => {
                    if (await cancelLeave(selectedRequest.id)) setSelectedRequest(null)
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
