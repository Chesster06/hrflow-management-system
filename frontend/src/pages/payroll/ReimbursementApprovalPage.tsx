import { PayrollApprovalPage } from './PayrollApprovalPage'
import { formatAmount, formatRequestDate, useRequests } from './UseRequests'

export function ReimbursementApprovalPage({ employeeId }: { employeeId: string }) {
  const { records, busy, feedback, decide, revoke } = useRequests('reimbursement', 'review')
  const requests = records.map((claim) => ({
    ...claim,
    date: formatRequestDate(claim.expenseDate),
    detail: claim.claimType,
    value: formatAmount(claim.amountSen),
  }))
  return <PayrollApprovalPage type="reimbursement" requests={requests} employeeId={employeeId} busy={busy} feedback={feedback} decide={decide} revoke={revoke} />
}
