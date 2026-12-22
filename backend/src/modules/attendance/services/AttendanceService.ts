import { randomUUID } from 'node:crypto'
import type { Request } from 'express'
import { getAuthenticatedUser, ApiError, audit, localDate } from '../../../shared/Access.js'
import {
  deletePendingRemoteAttendance, findAttendanceRequest, findCorrectionEvent, findLatestAttendanceEvent,
  findRemoteAttendanceOwner, hasPendingCorrection, inAttendanceTransaction, insertAttendanceCorrection,
  insertAttendanceEvent, insertRemoteAttendanceRequest, listAttendanceEvents, listAttendanceRequests,
  readApprovedCorrection, readCorrectionForApproval, setAttendanceRequestStatus, updateAttendanceEventTime,
  type AttendanceCorrection, type AttendanceEvent, type AttendanceQueue, type DateRange, type EventType,
} from '../repositories/AttendanceRepository.js'
const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur', hourCycle: 'h23',
  hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3,
})

function weekOf(today: string): DateRange {
  const date = new Date(today)
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7)
  const startDate = date.toISOString().slice(0, 10)
  date.setUTCDate(date.getUTCDate() + 6)
  return { startDate, endDate: date.toISOString().slice(0, 10) }
}
function latestEvent(employeeId: string) {
  return findLatestAttendanceEvent(employeeId)
}

export function eventsBetween(employeeId: string, { startDate, endDate }: DateRange) {
  return listAttendanceEvents(employeeId, { startDate, endDate })
}

export function attendanceHistory(employeeId: string, range?: DateRange) {
  const now = new Date()
  const today = localDate(now)
  const period = range ?? weekOf(today)
  return {
    serverNow: now.toISOString(), today, ...period,
    clockedIn: latestEvent(employeeId)?.eventType === 'in',
    records: eventsBetween(employeeId, period),
  }
}

export function recordClockEvent(request: Request, eventType: EventType) {
  const employeeId = getAuthenticatedUser(request).id
  return inAttendanceTransaction(() => {
    const previous = latestEvent(employeeId)
    if (eventType === (previous?.eventType ?? 'out')) {
      throw new ApiError(409, eventType === 'in' ? 'You are already clocked in.' : 'Clock in before clocking out.')
    }
    const now = new Date()
    const date = localDate(now)
    const time = timeFormatter.format(now)
    // Corrections can move the work time into the future without changing the actual scan time.
    if (previous && now.getTime() < Date.parse(previous.recordedAt)) {
      throw new ApiError(409, 'Server time is earlier than your last clock event.')
    }
    const attendanceEventId = randomUUID()
    insertAttendanceEvent({ id: attendanceEventId, employeeId, eventType, date, time, recordedAt: now.toISOString() })
    audit(request, eventType === 'in' ? 'Clock in' : 'Clock out', 'Attendance', attendanceEventId)
    return { id: attendanceEventId, employeeId, eventType, date, time }
  }, true)
}
type CorrectionInput = {
  attendanceRecordId: string
  correctedDate: string
  correctedTime: string
  reason: string
  pairedAttendanceRecordId?: string
  pairedCorrectedDate?: string
  pairedCorrectedTime?: string
}

type SequencedEvent = AttendanceEvent & { sequence: number }
type CorrectionTarget = { event: SequencedEvent; date: string; time: string }

function getCorrectionEvent(employeeId: string, attendanceRecordId: string) {
  const event = findCorrectionEvent(employeeId, attendanceRecordId)
  if (!event) throw new ApiError(404, 'Attendance event not found.')
  return event
}

function correctionTargets(employeeId: string, proposal: Omit<CorrectionInput, 'reason'>) {
  const pairValues = [proposal.pairedAttendanceRecordId, proposal.pairedCorrectedDate, proposal.pairedCorrectedTime]
  const hasPair = pairValues.some(value => value != null)
  if (hasPair && pairValues.some(value => !value)) {
    throw new ApiError(400, 'Clock In and Clock Out corrections must be submitted together.')
  }

  const primary = getCorrectionEvent(employeeId, proposal.attendanceRecordId)
  const paired = hasPair ? getCorrectionEvent(employeeId, proposal.pairedAttendanceRecordId as string) : undefined
  if (paired && paired.id === primary.id) throw new ApiError(400, 'Clock In and Clock Out must be different events.')
  if (paired && paired.eventType === primary.eventType) {
    throw new ApiError(400, 'A correction must include one Clock In and one Clock Out event.')
  }

  const targets: CorrectionTarget[] = [{ event: primary, date: proposal.correctedDate, time: proposal.correctedTime }]
  if (paired) targets.push({ event: paired, date: proposal.pairedCorrectedDate as string, time: proposal.pairedCorrectedTime as string })
  return { primary, paired, targets }
}

export function submitCorrection(request: Request, proposal: CorrectionInput) {
  const employeeId = getAuthenticatedUser(request).id
  return inAttendanceTransaction(() => {
    const { primary, paired, targets } = correctionTargets(employeeId, proposal)
    const attendanceRecordIds = targets.map(target => target.event.id)
    const duplicate = hasPendingCorrection(employeeId, attendanceRecordIds[0], attendanceRecordIds[1] ?? '')
    if (duplicate) throw new ApiError(409, 'One of these events already has a pending correction.')
    const correctionRequestId = randomUUID()
    const inserted = insertAttendanceCorrection({ id: correctionRequestId, employeeId, primary, paired,
      correctedDate: proposal.correctedDate, correctedTime: proposal.correctedTime,
      pairedCorrectedDate: proposal.pairedCorrectedDate, pairedCorrectedTime: proposal.pairedCorrectedTime,
      reason: proposal.reason })
    if (!inserted) throw new ApiError(409, 'This event already has a pending correction.')
    audit(request, 'Requested correction', 'Attendance', correctionRequestId)
    return getRequests('corrections', employeeId, correctionRequestId)[0]
  }, true)
}

type RemotePeriod = {
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  remark: string
}

export function submitRemote(request: Request, period: RemotePeriod) {
  const employeeId = getAuthenticatedUser(request).id
  return inAttendanceTransaction(() => {
    const remoteRequestId = randomUUID()
    if (!insertRemoteAttendanceRequest({ id: remoteRequestId, employeeId, ...period })) {
      throw new ApiError(409, 'A request for this period already exists.')
    }
    audit(request, 'Requested remote attendance', 'Attendance', remoteRequestId)
    return getRequests('remote', employeeId, remoteRequestId)[0]
  }, true)
}

export function cancelRemote(request: Request, remoteRequestId: string) {
  const currentUser = getAuthenticatedUser(request)
  return inAttendanceTransaction(() => {
    const remoteRequest = findRemoteAttendanceOwner(remoteRequestId)
    if (!remoteRequest) throw new ApiError(404, 'Remote attendance request not found.')
    if (remoteRequest.employee_id !== currentUser.id) throw new ApiError(403, 'You can only cancel your own remote attendance requests.')
    if (remoteRequest.status !== 'pending') throw new ApiError(409, 'Only pending remote attendance requests can be cancelled.')
    if (!deletePendingRemoteAttendance(remoteRequestId, currentUser.id)) {
      throw new ApiError(409, 'This remote attendance request is no longer pending.')
    }
    audit(request, 'Cancelled remote attendance request', 'Attendance', remoteRequestId)
    return { cancelled: true }
  }, true)
}

export type Queue = AttendanceQueue

export function getRequests(queue: Queue, employeeId?: string, requestId?: string) {
  return listAttendanceRequests(queue, employeeId, requestId)
}

function applyCorrection(employeeId: string, correctionRequestId: string) {
  const correction = readCorrectionForApproval(employeeId, correctionRequestId) as AttendanceCorrection & CorrectionInput
  const { targets } = correctionTargets(employeeId, correction)
  const originalValues = [
    { target: targets[0], date: correction.originalDate, time: correction.originalTime, eventType: correction.originalEventType },
    ...(targets[1] && correction.pairedOriginalDate && correction.pairedOriginalTime && correction.pairedOriginalEventType
      ? [{ target: targets[1], date: correction.pairedOriginalDate, time: correction.pairedOriginalTime, eventType: correction.pairedOriginalEventType }] : []),
  ]
  if (originalValues.some(({ target, date, time, eventType }) =>
    target.event.date !== date || target.event.time !== time || target.event.eventType !== eventType)) {
    throw new ApiError(409, 'The original clock event has changed.')
  }
  updateAttendanceEventTime(employeeId, targets[0].event.id, correction.correctedDate, correction.correctedTime + ':00.000')
  if (targets[1]) updateAttendanceEventTime(employeeId, targets[1].event.id,
    correction.pairedCorrectedDate as string, (correction.pairedCorrectedTime as string) + ':00.000')
}

function revertCorrection(employeeId: string, correctionRequestId: string) {
  const correction = readApprovedCorrection(employeeId, correctionRequestId) as (AttendanceCorrection & CorrectionInput) | undefined
  if (!correction) throw new ApiError(409, 'Only an approved correction can be revoked.')

  const currentTargets = correctionTargets(employeeId, {
    attendanceRecordId: correction.attendanceRecordId,
    correctedDate: correction.originalDate,
    correctedTime: correction.originalTime,
    pairedAttendanceRecordId: correction.pairedAttendanceRecordId,
    pairedCorrectedDate: correction.pairedOriginalDate ?? undefined,
    pairedCorrectedTime: correction.pairedOriginalTime?.slice(0, 5),
  })
  const correctedValues = [
    { target: currentTargets.targets[0], date: correction.correctedDate, time: correction.correctedTime },
    ...(currentTargets.targets[1] && correction.pairedCorrectedDate && correction.pairedCorrectedTime
      ? [{ target: currentTargets.targets[1], date: correction.pairedCorrectedDate, time: correction.pairedCorrectedTime }] : []),
  ]
  if (correctedValues.some(({ target, date, time }) => target.event.date !== date || target.event.time.slice(0, 5) !== time)) {
    throw new ApiError(409, 'The corrected clock event has changed.')
  }
  updateAttendanceEventTime(employeeId, currentTargets.targets[0].event.id, correction.originalDate, correction.originalTime)
  if (currentTargets.targets[1]) updateAttendanceEventTime(employeeId, currentTargets.targets[1].event.id,
    correction.pairedOriginalDate as string, correction.pairedOriginalTime as string)
}

export function decideRequest(request: Request, queue: Queue, requestId: string, status: 'approved' | 'rejected') {
  const reviewingUser = getAuthenticatedUser(request)
  inAttendanceTransaction(() => {
    const requestRecord = findAttendanceRequest(queue, requestId)
    if (!requestRecord) throw new ApiError(404, 'Request not found.')
    const revokingApproval = (queue === 'corrections' || queue === 'remote') && requestRecord.status === 'approved' && status === 'rejected'
    if (!revokingApproval && requestRecord.status !== 'pending') throw new ApiError(409, 'This request has already been reviewed.')

    if (revokingApproval && queue === 'corrections') revertCorrection(requestRecord.employee_id, requestId)
    else if (queue === 'corrections' && status === 'approved') applyCorrection(requestRecord.employee_id, requestId)
    setAttendanceRequestStatus(queue, requestId, status, reviewingUser.id, new Date().toISOString())
    const subject = queue === 'corrections' ? 'Attendance correction' : 'Remote attendance'
    audit(request, revokingApproval ? `${subject} approval revoked` : `${subject} ${status}`, 'Attendance', requestId)
  }, true)
}
