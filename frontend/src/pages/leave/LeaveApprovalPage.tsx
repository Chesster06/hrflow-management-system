import { DataTable } from '../../components/pages/DataTable'
import { Eye, X } from 'lucide-react'
import { useState } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { ClaimAttachments } from '../../components/payroll/ClaimAttachments'
import { pageDefinitions } from '../../config/PageDefinitions'
import { leaveTypeDefinitions, type LeaveRequest, type LeaveStatus, type LeaveType } from '../../config/LeaveTypes'

import { DecisionButtons } from '../payroll/DecisionButtons'
import { formatRequestDate, useRequests } from '../payroll/UseRequests'

const approvalStatuses: Array<'all' | LeaveStatus> = ['all', 'pending', 'approved', 'rejected']

export function LeaveApprovalPage({ employeeId }: { employeeId: string }) {
  const { records: requests, decide, revokeLeave, feedback, busy } = useRequests('leave', 'review')
  const page = pageDefinitions['leave-approval']
  const [leaveTypeFilter, setLeaveTypeFilter] = useState<'all' | LeaveType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | LeaveStatus>('all')
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null)
  const [activeSection, setActiveSection] = useState<'pending' | 'settled'>('pending')
  const visibleRequests = requests.filter((request) => (
    (leaveTypeFilter === 'all' || request.leaveType === leaveTypeFilter)
    && (statusFilter === 'all' || request.status === statusFilter)
  ))

  function filterStatus(status: 'all' | LeaveStatus) {
    setStatusFilter(status)
    if (status !== 'all') setActiveSection(status === 'pending' ? 'pending' : 'settled')
  }

  const pendingRequests = visibleRequests.filter((request) => request.status === 'pending')
  const settledRequests = visibleRequests.filter((request) => request.status !== 'pending')

  const renderRequestTable = (requestList: LeaveRequest[], tableClass: string) => (
    <div className="table-wrapper">
      <DataTable className={`data-table approval-table leave-approval-table ${tableClass}`}>
        <thead><tr><th>Employee</th><th>Leave type</th><th>Start date</th><th>End date</th><th>Days</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          {requestList.map((request) => (
            <tr key={request.id} data-request-id={request.id}>
              <td><strong>{request.employee}</strong></td>
              <td>{leaveTypeDefinitions[request.leaveType].label}</td>
              <td>{formatRequestDate(request.startDate)}</td>
              <td>{formatRequestDate(request.endDate)}</td>
              <td>{request.days}</td>
              <td>{request.reason}</td>
              <td><StatusIndicator status={request.status} /></td>
              <td>
                <div className="leave-approval-actions">
                  <button className="approval-button leave-view-button" type="button" aria-label={`View details for leave ${request.id}`} onClick={() => setSelectedRequest(request)}>
                    <Eye size={14} /> View Details
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  )

  return (
    <main className="page-content">
      <PageHeader eyebrow={page.eyebrow} title={page.title} description={page.description} />
      {feedback}
      <PagePanel title="Leave approval queue" description="Approve or reject leave requests from all employees and leave types.">
        <div className="filter-bar">
          <label className="filter-field"><span>Leave type</span><select className="form-input leave-type-filter" value={leaveTypeFilter} onChange={(event) => setLeaveTypeFilter(event.target.value as 'all' | LeaveType)}><option value="all">All leave types</option>{Object.entries(leaveTypeDefinitions).map(([value, definition]) => <option key={value} value={value}>{definition.label}</option>)}</select></label>
          <label className="filter-field"><span>Status</span><select className="form-input leave-status-filter" value={statusFilter} onChange={(event) => filterStatus(event.target.value as 'all' | LeaveStatus)}>{approvalStatuses.map((status) => <option key={status} value={status}>{status === 'all' ? 'All statuses' : status[0].toUpperCase() + status.slice(1)}</option>)}</select></label>
        </div>
        <div className="leave-approval-tabs" role="tablist" aria-label="Leave request sections">
          <button className={`leave-approval-tab${activeSection === 'pending' ? ' is-active' : ''}`} id="pending-leave-tab" type="button" role="tab" aria-selected={activeSection === 'pending'} aria-controls="pending-leave-panel" onClick={() => setActiveSection('pending')}>
            <span>Pending requests</span><span className="leave-approval-count">{pendingRequests.length}</span>
          </button>
          <button className={`leave-approval-tab${activeSection === 'settled' ? ' is-active' : ''}`} id="settled-leave-tab" type="button" role="tab" aria-selected={activeSection === 'settled'} aria-controls="settled-leave-panel" onClick={() => setActiveSection('settled')}>
            <span>Settled requests</span><span className="leave-approval-count">{settledRequests.length}</span>
          </button>
        </div>
        {activeSection === 'pending' ? (
          <section className="leave-approval-tab-panel" id="pending-leave-panel" role="tabpanel" aria-labelledby="pending-leave-tab">
            {pendingRequests.length > 0 ? renderRequestTable(pendingRequests, 'leave-pending-table') : <p className="leave-empty-state">No pending leave requests.</p>}
          </section>
        ) : (
          <section className="leave-approval-tab-panel" id="settled-leave-panel" role="tabpanel" aria-labelledby="settled-leave-tab">
            {settledRequests.length > 0 ? renderRequestTable(settledRequests, 'leave-settled-table') : <p className="leave-empty-state">No settled leave requests.</p>}
          </section>
        )}
      </PagePanel>
      {selectedRequest && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedRequest(null)}>
          <section className="modal-card leave-detail-card" role="dialog" aria-modal="true" aria-labelledby="leave-detail-title">
            <div className="modal-header">
              <div>
                <span className="eyebrow">LEAVE REQUEST</span>
                <h2 id="leave-detail-title">Leave details</h2>
                <p>Review the complete leave request before taking action.</p>
              </div>
              <button className="modal-close" type="button" aria-label="Close leave details" onClick={() => setSelectedRequest(null)}><X size={18} /></button>
            </div>
            <div className="leave-detail-grid">
              <div><span>Employee</span><strong>{selectedRequest.employee}</strong></div>
              <div><span>Leave type</span><strong>{leaveTypeDefinitions[selectedRequest.leaveType].label}</strong></div>
              <div><span>Start date</span><strong>{formatRequestDate(selectedRequest.startDate)}</strong></div>
              <div><span>End date</span><strong>{formatRequestDate(selectedRequest.endDate)}</strong></div>
              <div><span>Duration</span><strong>{selectedRequest.days} {selectedRequest.days === 1 ? 'day' : 'days'}</strong></div>
              <div><span>Status</span><StatusIndicator status={selectedRequest.status} /></div>
              <div className="leave-detail-full"><span>Reason</span><strong>{selectedRequest.reason}</strong></div>
            </div>
            <ClaimAttachments attachments={selectedRequest.attachments} employee={selectedRequest.employee} />
            <div className="modal-actions">
              {selectedRequest.status === 'pending' && (
                <DecisionButtons
                  allowSelfReview
                  request={selectedRequest}
                  employeeId={employeeId}
                  busy={busy}
                  decide={async (id, status) => {
                    if (await decide(id, status)) setSelectedRequest(null)
                  }}
                />
              )}
              {selectedRequest.status === 'approved' && (
                <button className="approval-button approval-button-reject" type="button" disabled={busy}
                  onClick={async () => {
                    setSelectedRequest(null)
                    if (await revokeLeave(selectedRequest.id)) setStatusFilter('all')
                  }}>
                  <X size={14} /> Revoke approval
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
