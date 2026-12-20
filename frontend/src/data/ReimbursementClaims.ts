import type { RequestRecord } from '../pages/payroll/RequestTypes'

export type ClaimSubmission = {
  claimType: string
  expenseDate: string
  amount: string
  description: string
  attachments: File[]
}

export type ReimbursementClaim = RequestRecord & Omit<ClaimSubmission, 'amount' | 'attachments'> & {
  amountSen: number
}
