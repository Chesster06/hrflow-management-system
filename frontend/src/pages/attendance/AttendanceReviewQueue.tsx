import { DataTable } from '../../components/pages/DataTable'
import { Check, Eye, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { AttendanceRequest, ReviewDecision } from '../../data/Attendance'
import { useAttendanceData } from './AttendanceData'
import { LoadingState } from '../../components/pages/LoadingState'

type ReviewQueueProps<T> = {
  kind: 'correction' | 'remote-attendance'
  headers: string[]
  cells: (request: T) => ReactNode
  details: (request: T) => ReactNode
}

export function AttendanceReviewQueue<T extends AttendanceRequest>({ kind, headers, cells, details }: ReviewQueueProps<T>) {
  const remote = kind === 'remote-attendance'
  const page = pageDefinitions[remote ? 'remote-attendance-approval' : 'correction-approval']
  const path = remote ? '/attendance/remote' : '/attendance/corrections'
  const label = remote ? 'Remote attendance' : 'Correction'
  const detailClass = remote ? 'remote-attendance-detail' : 'attendance-correction-detail'
  const description = remote
    ? 'Approve or reject attendance requests submitted outside the office area.'
    : 'Accept or reject a correction after reviewing the original and proposed Clock In and Clock Out.'
  const { data, feedback, busy, loading, save } = useAttendanceData<T[]>(path + '/review')
  const [selected, setSelected] = useState<T | null>(null)
  const [active, setActive] = useState<'pending' | 'settled'>('pending')
  const sections = {
    pending: data?.filter(request => request.status === 'pending') ?? [],
    settled: data?.filter(request => request.status !== 'pending') ?? [],
  }
  const decide = (id: string, status: ReviewDecision) => save(path + '/' + encodeURIComponent(id), 'PATCH', { status })
  const decideSelected = async (status: ReviewDecision) => {
    if (!selected || selected.status !== 'pending') return
    if (await decide(selected.id, status)) setSelected(null)
  }
  const revokeApproval = async () => {
    if (!selected || selected.status !== 'approved') return
    const message = remote
      ? 'Revoke approval and mark this remote attendance request as Rejected?'
      : 'Revoke approval, restore the original attendance times and mark this correction as Rejected?'
    if (!window.confirm(message)) return
    if (await decide(selected.id, 'rejected')) setSelected(null)
  }

  return (
    <main className="page-content">
      <PageHeader title={page.title} description={page.description} />
      {feedback}
      {loading ? <PagePanel title={label + ' queue'} description={description}><LoadingState /></PagePanel> : data && <PagePanel title={label + ' queue'} description={description}>
        <div className={`leave-approval-tabs ${kind}-approval-tabs`} role="tablist" aria-label={label + ' request sections'}>
          {(['pending', 'settled'] as const).map(section => (
            <button key={section} className={`leave-approval-tab${active === section ? ' is-active' : ''}`}
              id={`${section}-${kind}-tab`} type="button" role="tab" aria-selected={active === section}
              aria-controls={`${section}-${kind}-panel`} onClick={() => setActive(section)}>
              <span>{section === 'pending' ? 'Pending' : 'Settled'} requests</span>
              <span className="leave-approval-count">{sections[section].length}</span>
            </button>
          ))}
        </div>
        <section className="leave-approval-tab-panel" id={`${active}-${kind}-panel`} role="tabpanel" aria-labelledby={`${active}-${kind}-tab`}>
          {sections[active].length > 0 ? (
            <div className="table-wrapper">
              <DataTable className={`data-table approval-table attendance-review-table ${kind}-approval-table`}>
                <thead><tr><th>Employee</th>{headers.map(header => <th key={header}>{header}</th>)}<th>Status</th><th>Action</th></tr></thead>
                <tbody>{sections[active].map(request => {
                  const actionLabel = `${label.toLowerCase()} ${request.id}`
                  return <tr key={request.id} data-correction-id={remote ? undefined : request.id} data-remote-attendance-id={remote ? request.id : undefined}>
                    <td><strong>{request.employee} ({request.employeeId})</strong></td>
                    {cells(request)}
                    <td><StatusIndicator status={request.status} /></td>
                    <td><div className="approval-actions">
                      <button className="approval-button reimbursement-view-button" type="button" aria-label={'View details for ' + actionLabel}
                        onClick={() => setSelected(request)}><Eye size={14} /> View Details</button>
                    </div></td>
                  </tr>
                })}</tbody>
              </DataTable>
            </div>
          ) : <p className="attendance-empty-state">No {active} {label.toLowerCase()} requests.</p>}
        </section>
      </PagePanel>}
      {selected && (
        <div className="modal-overlay" role="presentation" onMouseDown={event => event.target === event.currentTarget && setSelected(null)}>
          <section className={`modal-card ${detailClass}-card`} role="dialog" aria-modal="true" aria-labelledby={detailClass + '-title'}>
            <div className="modal-header">
              <div>
                <span className="eyebrow">{remote ? 'REMOTE ATTENDANCE' : 'ATTENDANCE CORRECTION'}</span>
                <h2 id={detailClass + '-title'}>{label} details</h2>
                <p>{remote ? 'Review the requested remote attendance period before taking action.' : 'Review the original and proposed Clock In and Clock Out before taking action.'}</p>
              </div>
              <button className="modal-close" type="button" aria-label={`Close ${label.toLowerCase()} details`} onClick={() => setSelected(null)}><X size={18} /></button>
            </div>
            <div className={detailClass + '-grid'}>
              <div><span>Employee</span><strong>{selected.employee} ({selected.employeeId})</strong></div>
              <div><span>Status</span><StatusIndicator status={selected.status} /></div>
              {details(selected)}
              {selected.reviewerId && <div><span>Reviewer ID</span><strong>{selected.reviewerId}</strong></div>}
              {selected.decidedAt && <div><span>Decision time (MYT)</span><strong>{new Date(selected.decidedAt).toLocaleString('en-GB', { timeZone: 'Asia/Kuala_Lumpur' })}</strong></div>}
            </div>
            <div className="modal-actions">
              {selected.status === 'pending' && <>
                <button className="approval-button approval-button-approve" type="button" disabled={busy}
                  onClick={() => decideSelected('approved')}><Check size={14} /> Accept</button>
                <button className="approval-button approval-button-reject" type="button" disabled={busy}
                  onClick={() => decideSelected('rejected')}><X size={14} /> Reject</button>
              </>}
              {selected.status === 'approved' && <button className="approval-button approval-button-reject" type="button" disabled={busy} onClick={revokeApproval}><X size={14} /> Revoke approval</button>}
              <button className="outline-button" type="button" onClick={() => setSelected(null)}>Close</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
