import { z } from 'zod'
import { ApiError } from '../../../shared/Access.js'
import { attachments, saveAttachments } from './RequestAttachments.js'
import {
  insertLeaveSubmission, insertOvertimeSubmission, insertReimbursementSubmission,
  leavePeriodOverlaps, overtimePeriodOverlaps,
} from '../repositories/RequestSubmissionRepository.js'

const dateField = z.iso.date().refine((dateValue) => !dateValue.startsWith('0000-'), 'Enter a valid date.')
const reason = z.string().trim().min(1, 'Enter a reason.').max(2000)
const leaveSubmission = z.strictObject({
  leaveType: z.enum(['annual-leave', 'sick-leave', 'emergency-leave', 'unpaid-leave']),
  startDate: dateField,
  endDate: dateField,
  reason,
  attachments,
})

const claimSubmission = z.strictObject({
  claimType: z.string().trim().min(1, 'Enter a claim type.').max(100),
  expenseDate: dateField,
  amount: z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/, 'Enter an amount with up to two decimal places.'),
  description: z.string().trim().max(2000).default(''),
  attachments,
})

const time = z.iso.time({ precision: -1 })
const overtimeSubmission = z.strictObject({ workDate: dateField, startTime: time, endTime: time, reason })

type Submission = { requestId: string; employeeId: string; createdAt: string; body: unknown }

export function submitLeave({ requestId, employeeId, createdAt, body }: Submission) {
  const { leaveType, startDate, endDate, reason, attachments } = leaveSubmission.parse(body)
  if (endDate < startDate) throw new ApiError(400, 'End date cannot be before start date.')
  const days = (Date.parse(endDate) - Date.parse(startDate)) / 86_400_000 + 1
  if (leavePeriodOverlaps(employeeId, endDate, startDate)) {
    throw new ApiError(409, 'This period overlaps an existing leave request.')
  }
  insertLeaveSubmission({ requestId, employeeId, createdAt, leaveType, startDate, endDate, days, reason })
  saveAttachments({ leaveId: requestId }, attachments)
}

export function submitReimbursement({ requestId, employeeId, createdAt, body }: Submission) {
  const { claimType, expenseDate, amount, description, attachments } = claimSubmission.parse(body)
  const [ringgit, sen = ''] = amount.split('.')
  const amountSen = Number(ringgit) * 100 + Number(sen.padEnd(2, '0'))
  if (!amountSen) throw new ApiError(400, 'Amount must be greater than zero.')
  insertReimbursementSubmission({ requestId, employeeId, createdAt, claimType, expenseDate, amountSen, description })
  saveAttachments({ claimId: requestId }, attachments)
}

function minutesSinceMidnight(value: string) {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

export function submitOvertime({ requestId, employeeId, createdAt, body }: Submission) {
  const { workDate, startTime, endTime, reason } = overtimeSubmission.parse(body)
  const minutes = minutesSinceMidnight(endTime) - minutesSinceMidnight(startTime)
  if (minutes <= 0) throw new ApiError(400, 'End time must be after start time on the same day.')
  if (overtimePeriodOverlaps(employeeId, workDate, endTime, startTime)) {
    throw new ApiError(409, 'This period overlaps an existing overtime request.')
  }
  insertOvertimeSubmission({ requestId, employeeId, createdAt, workDate, startTime, endTime, minutes, reason })
}
