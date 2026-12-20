import type { RequestRecord, RequestStatus } from '../pages/payroll/RequestTypes'

export type LeaveType = 'annual-leave' | 'sick-leave' | 'emergency-leave' | 'unpaid-leave'
export type LeaveStatus = RequestStatus

export type LeaveSubmission = {
  leaveType: LeaveType
  startDate: string
  endDate: string
  reason: string
  attachments: File[]
}

export type LeaveTypeDefinition = {
  label: string
  panelDescription: string
}

export const leaveTypeDefinitions: Record<LeaveType, LeaveTypeDefinition> = {
  'annual-leave': { label: 'Annual Leave', panelDescription: 'Submit your annual leave dates for approval.' },
  'sick-leave': { label: 'Sick Leave', panelDescription: 'Submit a sick leave request and attach supporting documents if needed.' },
  'emergency-leave': { label: 'Emergency Leave', panelDescription: 'Submit an emergency leave request for urgent personal matters.' },
  'unpaid-leave': { label: 'Unpaid Leave', panelDescription: 'Submit a request for leave without pay.' },
}

export type LeaveRequest = RequestRecord & Omit<LeaveSubmission, 'attachments'> & { days: number }
