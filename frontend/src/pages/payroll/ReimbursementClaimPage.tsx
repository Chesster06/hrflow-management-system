import { Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'
import { allowedAttachmentTypes, attachmentHint, selectedFiles } from '../../utils/FileAttachments'
import { useRequests } from './UseRequests'

export function ReimbursementClaimPage({ onSubmitted }: { onSubmitted: () => void }) {
  const { submit, feedback, busy } = useRequests('reimbursement', 'new')
  const page = pageDefinitions['reimbursement-claim']
  const [claimType, setClaimType] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const claimForm = new FormData(event.currentTarget)
    const saved = await submit({
      claimType: claimType === 'Other' ? String(claimForm.get('otherClaimType')).trim() : claimType,
      expenseDate: String(claimForm.get('expenseDate')),
      amount: String(claimForm.get('amount')),
      description: String(claimForm.get('description')).trim(),
      attachments: selectedFiles(claimForm, 'receipts'),
    })
    if (saved) onSubmitted()
  }

  return (
    <main className="page-content">
      <PageHeader eyebrow={page.eyebrow} title={page.title} description={page.description} />
      <div className="page-columns page-columns-single">
        <PagePanel title="Submit reimbursement" description="Add a claim for an approved business expense.">
          <form className="form-grid form-grid-single" onSubmit={handleSubmit}>
            <label className="form-field">
              <span>Claim type</span>
              <select className="form-input" required disabled={busy} value={claimType} onChange={(event) => setClaimType(event.target.value)}>
                <option value="" disabled>Select claim type</option>
                <option>Travel</option>
                <option>Meals</option>
                <option>Office supplies</option>
                <option>Other</option>
              </select>
            </label>
            {claimType === 'Other' && (
              <label className="form-field">
                <span>Specify claim type</span>
                <input className="form-input" name="otherClaimType" disabled={busy} maxLength={100} placeholder="Specify claim type" required />
              </label>
            )}
            <label className="form-field"><span>Expense date</span><input className="form-input" name="expenseDate" disabled={busy} type="date" required /></label>
            <label className="form-field"><span>Amount</span><input className="form-input" name="amount" disabled={busy} type="number" min="0.01" max="9999999999.99" step="0.01" placeholder="RM 0.00" required /></label>
            <label className="form-field"><span>Description</span><textarea className="form-input form-textarea" name="description" disabled={busy} maxLength={2000} placeholder="Describe the business expense" /></label>
            <label className="form-field">
              <span>Receipt</span>
              <input className="form-input" id="receipt-upload" name="receipts" type="file" multiple accept={allowedAttachmentTypes} disabled={busy} />
              <small className="form-helper">{attachmentHint}</small>
            </label>
            {feedback}
            <div className="form-actions"><button className="primary-button" type="submit" disabled={busy}><Send size={16} /> Submit claim</button></div>
          </form>
        </PagePanel>
      </div>
    </main>
  )
}
