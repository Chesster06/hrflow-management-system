import type { RequestAttachment } from '../../utils/FileAttachments'

export type RequestStatus = 'pending' | 'approved' | 'rejected'
export type Decision = Exclude<RequestStatus, 'pending'>

export type RequestRecord = {
  id: string
  employeeId: string
  employee: string
  status: RequestStatus
  createdAt: string
  reviewerId: string | null
  decidedAt: string | null
  attachments: RequestAttachment[]
}

export type OvertimeSubmission = {
  workDate: string
  startTime: string
  endTime: string
  reason: string
}

export type OvertimeRequest = RequestRecord & OvertimeSubmission & { minutes: number }
