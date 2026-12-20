import { DataTable } from '../../components/pages/DataTable'
import { Eye, Search, X } from 'lucide-react'
import { useState } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { pageDefinitions } from '../../config/PageDefinitions'
import { ClaimAttachments } from '../../components/payroll/ClaimAttachments'
import type { ReimbursementClaim } from '../../data/ReimbursementClaims'
import { formatAmount, formatRequestDate, useRequests } from './UseRequests'

export function ReimbursementListPage() {
  const { records: reimbursements, feedback, busy } = useRequests('reimbursement', 'history')
  const [query, setQuery] = useState('')
  const page = pageDefinitions['reimbursement-list']
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedClaim, setSelectedClaim] = useState<ReimbursementClaim | null>(null)
  const visibleReimbursements = reimbursements.filter((reimbursement) => {
    const searchableText = `${reimbursement.id} ${reimbursement.claimType}`.toLowerCase()
    const matchesSearch = searchableText.includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || reimbursement.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <main className="page-content">
      <PageHeader eyebrow={page.eyebrow} title={page.title} description={page.description} />
      {feedback}
      <PagePanel title="Reimbursement list" description="Review your own reimbursement submissions in one place.">
        <form className="filter-bar" onSubmit={(event) => {
          event.preventDefault()
          setSearchTerm(query.trim())
        }}>
          <label className="filter-field"><span>Search claim</span><input className="form-input" value={query} onChange={(event) => {
            setQuery(event.target.value)
            if (!event.target.value) setSearchTerm('')
          }} placeholder="Claim ID or type" /></label>
          <label className="filter-field"><span>Status</span><select className="form-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
          <button className="outline-button filter-button" type="submit"><Search size={16} /> Search</button>
        </form>
        <div className="table-wrapper">
          <DataTable className="data-table reimbursement-table">
            <thead><tr><th>Claim ID</th><th>Employee</th><th>Claim type</th><th>Expense date</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {visibleReimbursements.map((reimbursement) => (
                <tr key={reimbursement.id}>
                  <td><strong>{reimbursement.id}</strong></td>
                  <td>{reimbursement.employee}</td>
                  <td>{reimbursement.claimType}</td>
                  <td>{formatRequestDate(reimbursement.expenseDate)}</td>
                  <td>{formatAmount(reimbursement.amountSen)}</td>
                  <td><StatusIndicator status={reimbursement.status} /></td>
                  <td><button className="approval-button reimbursement-view-button" type="button"
                    aria-label={`View details for claim ${reimbursement.id}`} onClick={() => setSelectedClaim(reimbursement)}>
                    <Eye size={14} /> View Details
                  </button></td>
                </tr>
              ))}
              {!busy && !visibleReimbursements.length && <tr><td className="table-empty-cell" colSpan={7}>No matching claims.</td></tr>}
            </tbody>
          </DataTable>
        </div>
      </PagePanel>
      {selectedClaim && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedClaim(null)}>
          <section className="modal-card reimbursement-detail-card" role="dialog" aria-modal="true" aria-labelledby="reimbursement-list-detail-title">
            <div className="modal-header">
              <div>
                <span className="eyebrow">REIMBURSEMENT CLAIM</span>
                <h2 id="reimbursement-list-detail-title">Claim details</h2>
                <p>Review the complete reimbursement claim and its supporting documents.</p>
              </div>
              <button className="modal-close" type="button" aria-label="Close claim details" onClick={() => setSelectedClaim(null)}><X size={18} /></button>
            </div>
            <div className="reimbursement-detail-grid">
              <div><span>Claim ID</span><strong>{selectedClaim.id}</strong></div>
              <div><span>Employee</span><strong>{selectedClaim.employee} ({selectedClaim.employeeId})</strong></div>
              <div><span>Claim type</span><strong>{selectedClaim.claimType}</strong></div>
              <div><span>Expense date</span><strong>{formatRequestDate(selectedClaim.expenseDate)}</strong></div>
              <div><span>Amount</span><strong>{formatAmount(selectedClaim.amountSen)}</strong></div>
              <div><span>Status</span><StatusIndicator status={selectedClaim.status} /></div>
              {selectedClaim.description && <div className="claim-description"><span>Description</span><strong>{selectedClaim.description}</strong></div>}
            </div>
            <ClaimAttachments attachments={selectedClaim.attachments} employee={selectedClaim.employee} />
            <div className="modal-actions reimbursement-detail-actions">
              <button className="outline-button" type="button" onClick={() => setSelectedClaim(null)}>Close</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
