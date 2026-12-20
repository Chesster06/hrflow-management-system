import { DataTable } from '../../components/pages/DataTable'
import { Eye, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PageHeader, PagePanel, SummaryCard } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { ClaimAttachments } from '../../components/payroll/ClaimAttachments'
import { pageDefinitions } from '../../config/PageDefinitions'
import { DecisionButtons, type ReviewControls } from './DecisionButtons'
import type { Decision, RequestRecord } from './RequestTypes'

type ApprovalPageType = 'ot' | 'reimbursement'

type ApprovalRequest = RequestRecord & {
  date: string
  detail: string
  value: string
  description?: string
}

type PayrollApprovalPageProps = ReviewControls & {
  type: ApprovalPageType
  requests: ApprovalRequest[]
  feedback: ReactNode
  revoke?: (id: string) => Promise<boolean>
}

type ApprovalPageContent = {
  pageKey: 'ot-approval' | 'reimbursement-approval'
  panelTitle: string
  panelDescription: string
  detailHeading: string
  valueHeading: string
}

const approvalMonth = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit',
})

const approvalPageContent: Record<ApprovalPageType, ApprovalPageContent> = {
  ot: {
    pageKey: 'ot-approval',
    panelTitle: 'OT approval queue',
    panelDescription: 'Review overtime requests before they are included in payroll.',
    detailHeading: 'OT hours',
    valueHeading: 'Remark',
  },
  reimbursement: {
    pageKey: 'reimbursement-approval',
    panelTitle: 'Reimbursement approval queue',
    panelDescription: 'Review employee claims before reimbursement is processed.',
    detailHeading: 'Claim type',
    valueHeading: 'Amount',
  },
}

export function PayrollApprovalPage(props: PayrollApprovalPageProps) {
  const { type, requests, feedback, employeeId, busy, decide, revoke } = props
  const content = approvalPageContent[type]
  const page = pageDefinitions[content.pageKey]
  const [activeSection, setActiveSection] = useState<'pending' | 'settled'>('pending')
  const [selectedRequest, setSelectedRequest] = useState<ApprovalRequest | null>(null)
  const detailDialogRef = useRef<HTMLElement | null>(null)
  const claimViewButtonRef = useRef<HTMLButtonElement | null>(null)

  const openRequestDetails = (request: ApprovalRequest, viewButton: HTMLButtonElement) => {
    claimViewButtonRef.current = viewButton
    setSelectedRequest(request)
  }

  const closeRequestDetails = () => {
    setSelectedRequest(null)
    window.requestAnimationFrame(() => claimViewButtonRef.current?.focus())
  }

  const decideSelectedRequest = async (id: string, status: Decision) => {
    if (await decide(id, status)) closeRequestDetails()
  }

  const revokeSelectedRequest = async () => {
    if (!selectedRequest || selectedRequest.status !== 'approved' || !revoke) return
    if (!window.confirm('Revoke this reimbursement approval and mark the claim as rejected?')) return
    if (await revoke(selectedRequest.id)) closeRequestDetails()
  }

  useEffect(() => {
    const detailDialog = detailDialogRef.current

    if (!selectedRequest || !detailDialog) {
      return undefined
    }

    const focusableElementSelector = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    const focusableElements = Array.from(detailDialog.querySelectorAll<HTMLElement>(focusableElementSelector))
    focusableElements[0]?.focus()

    const keepFocusInsideDialog = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') {
        return
      }

      const currentFocusableElements = Array.from(detailDialog.querySelectorAll<HTMLElement>(focusableElementSelector))
      const firstFocusableElement = currentFocusableElements[0]
      const lastFocusableElement = currentFocusableElements[currentFocusableElements.length - 1]

      if (!firstFocusableElement || !lastFocusableElement) {
        return
      }

      if (event.shiftKey && document.activeElement === firstFocusableElement) {
        event.preventDefault()
        lastFocusableElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastFocusableElement) {
        event.preventDefault()
        firstFocusableElement.focus()
      }
    }

    detailDialog.addEventListener('keydown', keepFocusInsideDialog)

    return () => detailDialog.removeEventListener('keydown', keepFocusInsideDialog)
  }, [selectedRequest])

  const currentMonth = approvalMonth.format(new Date())
  const approvedCount = requests.filter((request) => request.status === 'approved'
    && request.decidedAt && approvalMonth.format(new Date(request.decidedAt)) === currentMonth).length
  const pendingRequests = requests.filter((request) => request.status === 'pending')
  const settledRequests = requests.filter((request) => request.status !== 'pending')

  const renderReimbursementTable = (requestList: ApprovalRequest[], tableClass: string) => (
    <div className="table-wrapper">
      <DataTable className={`data-table approval-table payroll-approval-table ${tableClass}`}>
        <thead>
          <tr>
            <th>Employee</th>
            <th>Date</th>
            <th>{content.detailHeading}</th>
            <th>{content.valueHeading}</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {requestList.map((request) => (
            <tr key={request.id} data-request-id={request.id}>
              <td><strong>{request.employee}</strong></td>
              <td>{request.date}</td>
              <td>{request.detail}</td>
              <td>{request.value}</td>
              <td><StatusIndicator status={request.status} /></td>
              <td>
                <div className="approval-actions">
                  <button className="approval-button reimbursement-view-button" type="button" aria-label={`View details for claim ${request.id}`} onClick={(event) => openRequestDetails(request, event.currentTarget)}>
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
      <div className="summary-grid">
        <SummaryCard label="Pending approval" value={String(pendingRequests.length)} detail="Awaiting review" />
        <SummaryCard label="Approved this month" value={String(approvedCount)} detail="Ready for processing" />
        <SummaryCard label="Total requests" value={String(requests.length)} detail="Current queue" />
      </div>

      {type === 'reimbursement' ? (
        <PagePanel title={content.panelTitle} description={content.panelDescription}>
          <div className="payroll-approval-tabs" role="tablist" aria-label="Reimbursement request sections">
            <button className={`payroll-approval-tab${activeSection === 'pending' ? ' is-active' : ''}`} id="pending-approval-tab" type="button" role="tab" aria-selected={activeSection === 'pending'} aria-controls="pending-approval-panel" onClick={() => setActiveSection('pending')}>
              <span>Pending requests</span><span className="payroll-approval-count">{pendingRequests.length}</span>
            </button>
            <button className={`payroll-approval-tab${activeSection === 'settled' ? ' is-active' : ''}`} id="settled-approval-tab" type="button" role="tab" aria-selected={activeSection === 'settled'} aria-controls="settled-approval-panel" onClick={() => setActiveSection('settled')}>
              <span>Settled requests</span><span className="payroll-approval-count">{settledRequests.length}</span>
            </button>
          </div>
          {activeSection === 'pending' ? (
            <section className="payroll-approval-tab-panel" id="pending-approval-panel" role="tabpanel" aria-labelledby="pending-approval-tab">
              {pendingRequests.length > 0 ? renderReimbursementTable(pendingRequests, 'payroll-pending-table') : <p className="approval-empty-state">No pending reimbursement requests.</p>}
            </section>
          ) : (
            <section className="payroll-approval-tab-panel" id="settled-approval-panel" role="tabpanel" aria-labelledby="settled-approval-tab">
              {settledRequests.length > 0 ? renderReimbursementTable(settledRequests, 'payroll-settled-table') : <p className="approval-empty-state">No settled reimbursement requests.</p>}
            </section>
          )}
        </PagePanel>
      ) : (
        <PagePanel title={content.panelTitle} description={content.panelDescription}>
          <div className="table-wrapper">
            <DataTable className="data-table approval-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>{content.detailHeading}</th>
                  <th>{content.valueHeading}</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.length > 0 ? requests.map((request) => (
                  <tr key={request.id}>
                    <td><strong>{request.employee}</strong></td>
                    <td>{request.date}</td>
                    <td>{request.detail}</td>
                    <td>{request.value}</td>
                    <td><StatusIndicator status={request.status} /></td>
                    <td>
                      <div className="approval-actions">
                        <button className="approval-button reimbursement-view-button" type="button" aria-label={`View details for OT request ${request.id}`} onClick={(event) => openRequestDetails(request, event.currentTarget)}>
                          <Eye size={14} /> View Details
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : <tr><td className="table-empty-cell" colSpan={6}>No overtime requests yet.</td></tr>}
              </tbody>
            </DataTable>
          </div>
        </PagePanel>
      )}
      {selectedRequest && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeRequestDetails()}>
          <section ref={detailDialogRef} className="modal-card reimbursement-detail-card" role="dialog" aria-modal="true" aria-labelledby="payroll-request-detail-title">
            <div className="modal-header">
              <div>
                <span className="eyebrow">{type === 'reimbursement' ? 'REIMBURSEMENT CLAIM' : 'OVERTIME REQUEST'}</span>
                <h2 id="payroll-request-detail-title">{type === 'reimbursement' ? 'Claim details' : 'OT details'}</h2>
                <p>{type === 'reimbursement' ? 'Review the complete reimbursement claim before taking action.' : 'Review the overtime request before taking action.'}</p>
              </div>
              <button className="modal-close" type="button" aria-label={`Close ${type === 'reimbursement' ? 'claim' : 'OT'} details`} onClick={closeRequestDetails}><X size={18} /></button>
            </div>
            <div className="reimbursement-detail-grid">
              {type === 'reimbursement' ? <>
                <div><span>Employee</span><strong>{selectedRequest.employee}</strong></div>
                <div><span>Claim type</span><strong>{selectedRequest.detail}</strong></div>
                <div><span>Expense date</span><strong>{selectedRequest.date}</strong></div>
                <div><span>Amount</span><strong>{selectedRequest.value}</strong></div>
              </> : <>
                <div><span>Employee</span><strong>{selectedRequest.employee}</strong></div>
                <div><span>OT date</span><strong>{selectedRequest.date}</strong></div>
                <div><span>OT hours</span><strong>{selectedRequest.detail}</strong></div>
                <div className="claim-description"><span>Remark</span><strong>{selectedRequest.value}</strong></div>
              </>}
              <div><span>Status</span><StatusIndicator status={selectedRequest.status} /></div>
              {type === 'reimbursement' && selectedRequest.description && (
                <div className="claim-description"><span>Description</span><strong>{selectedRequest.description}</strong></div>
              )}
            </div>
            {type === 'reimbursement' && <ClaimAttachments attachments={selectedRequest.attachments} employee={selectedRequest.employee} />}
            <div className="modal-actions reimbursement-detail-actions">
              {selectedRequest.status === 'pending' && (
                <DecisionButtons
                  request={selectedRequest}
                  employeeId={employeeId}
                  busy={busy}
                  decide={decideSelectedRequest}
                  allowSelfReview
                />
              )}
              {selectedRequest.status === 'approved' && revoke && (
                <button className="approval-button approval-button-reject" type="button" disabled={busy} onClick={revokeSelectedRequest}>
                  <X size={14} /> Revoke approval
                </button>
              )}
              <button className="outline-button" type="button" onClick={closeRequestDetails}>Close</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
