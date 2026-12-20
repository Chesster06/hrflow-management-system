import { Check, X } from 'lucide-react'
import type { Decision, RequestRecord } from './RequestTypes'

export type ReviewControls = {
  employeeId: string
  busy: boolean
  decide: (id: string, status: Decision) => void | Promise<boolean | void>
}

type DecisionButtonsProps = ReviewControls & {
  allowSelfReview?: boolean
  request: Pick<RequestRecord, 'id' | 'employeeId' | 'status'>
}

export function DecisionButtons({ request, employeeId, busy, decide, allowSelfReview = false }: DecisionButtonsProps) {
  if (request.status !== 'pending') return null
  if (!allowSelfReview && request.employeeId === employeeId) {
    return <span className="approval-completed">Requires another reviewer</span>
  }
  return (
    <>
      <button className="approval-button approval-button-approve" type="button" disabled={busy}
        aria-label={`Approve ${request.id}`} onClick={() => decide(request.id, 'approved')}>
        <Check size={14} /> Approve
      </button>
      <button className="approval-button approval-button-reject" type="button" disabled={busy}
        aria-label={`Reject ${request.id}`} onClick={() => decide(request.id, 'rejected')}>
        <X size={14} /> Reject
      </button>
    </>
  )
}
