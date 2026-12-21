import { PayrollApprovalPage } from './PayrollApprovalPage'
import { formatHours, formatRequestDate, useRequests } from './UseRequests'

export function OTApprovalPage({ employeeId }: { employeeId: string }) {
  const { records, busy, feedback, decide, revoke } = useRequests('overtime', 'review')
  const requests = records.map((request) => ({
    ...request,
    date: formatRequestDate(request.workDate),
    detail: `${formatHours(request.minutes)} (${request.startTime} – ${request.endTime})`,
    value: request.reason,
  }))
  return <PayrollApprovalPage type="ot" requests={requests} employeeId={employeeId} busy={busy} feedback={feedback} decide={decide} revoke={revoke} />
}
