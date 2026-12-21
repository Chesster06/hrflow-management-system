import { randomUUID } from 'node:crypto'
import type { Request } from 'express'
import { database } from '../database/Database.js'
import { getAuthenticatedUser, ApiError, audit, localDate } from './Access.js'

type EventType = 'in' | 'out'
export type DateRange = { startDate: string; endDate: string }
type AttendanceEvent = {
  id: string
  employeeId: string
  eventType: EventType
  date: string
  time: string
}
const eventColumns = 'id, employee_id AS employeeId, event_type AS eventType, work_date AS date, event_time AS time'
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
  return database.prepare(`SELECT event_type AS eventType, created_at AS recordedAt FROM attendance_events
    WHERE employee_id = ? ORDER BY sequence DESC LIMIT 1`).get(employeeId) as
    { eventType: EventType; recordedAt: string } | undefined
}

export function eventsBetween(employeeId: string, { startDate, endDate }: DateRange) {
  return database.prepare(`SELECT ${eventColumns} FROM attendance_events
    WHERE employee_id = ? AND work_date BETWEEN ? AND ? ORDER BY sequence`)
    .all(employeeId, startDate, endDate) as AttendanceEvent[]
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
  return database.transaction(() => {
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
    database.prepare(`INSERT INTO attendance_events(id, employee_id, event_type, work_date, event_time, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(attendanceEventId, employeeId, eventType, date, time, now.toISOString())
    audit(request, eventType === 'in' ? 'Clock in' : 'Clock out', 'Attendance', attendanceEventId)
    return { id: attendanceEventId, employeeId, eventType, date, time }
  }).immediate()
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
  const event = database.prepare(`SELECT ${eventColumns}, sequence FROM attendance_events
    WHERE employee_id = ? AND id = ?`).get(employeeId, attendanceRecordId) as SequencedEvent | undefined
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
  return database.transaction(() => {
    const { primary, paired, targets } = correctionTargets(employeeId, proposal)
    const attendanceRecordIds = targets.map(target => target.event.id)
    const duplicate = database.prepare(`SELECT 1 FROM attendance_corrections
      WHERE employee_id = ? AND status = 'pending'
        AND (attendance_record_id IN (?, ?) OR paired_attendance_record_id IN (?, ?)) LIMIT 1`)
      .get(employeeId, attendanceRecordIds[0], attendanceRecordIds[1] ?? '', attendanceRecordIds[0], attendanceRecordIds[1] ?? '')
    if (duplicate) throw new ApiError(409, 'One of these events already has a pending correction.')
    const correctionRequestId = randomUUID()
    const insertResult = database.prepare(`INSERT INTO attendance_corrections (
      id, employee_id, attendance_record_id, original_date, original_time, original_event_type,
      corrected_date, corrected_time, paired_attendance_record_id, paired_original_date,
      paired_original_time, paired_original_event_type, paired_corrected_date, paired_corrected_time, reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(attendance_record_id) WHERE status = 'pending' DO NOTHING`)
      .run(correctionRequestId, employeeId, primary.id, primary.date, primary.time, primary.eventType,
        proposal.correctedDate, proposal.correctedTime, paired?.id ?? null, paired?.date ?? null,
        paired?.time ?? null, paired?.eventType ?? null, proposal.pairedCorrectedDate ?? null,
        proposal.pairedCorrectedTime ?? null, proposal.reason)
    if (!insertResult.changes) throw new ApiError(409, 'This event already has a pending correction.')
    audit(request, 'Requested correction', 'Attendance', correctionRequestId)
    return getRequests('corrections', employeeId, correctionRequestId)[0]
  }).immediate()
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
  return database.transaction(() => {
    const remoteRequestId = randomUUID()
    const insertResult = database.prepare(`INSERT INTO remote_attendance_requests
      (id, employee_id, start_date, start_time, end_date, end_time, remark)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(employee_id, start_date, start_time, end_date, end_time) WHERE status <> 'rejected' DO NOTHING`)
      .run(remoteRequestId, employeeId, period.startDate, period.startTime, period.endDate, period.endTime, period.remark)
    if (!insertResult.changes) throw new ApiError(409, 'A request for this period already exists.')
    audit(request, 'Requested remote attendance', 'Attendance', remoteRequestId)
    return getRequests('remote', employeeId, remoteRequestId)[0]
  }).immediate()
}

export function cancelRemote(request: Request, remoteRequestId: string) {
  const currentUser = getAuthenticatedUser(request)
  return database.transaction(() => {
    const remoteRequest = database.prepare('SELECT employee_id, status FROM remote_attendance_requests WHERE id=?').get(remoteRequestId) as
      { employee_id: string; status: string } | undefined
    if (!remoteRequest) throw new ApiError(404, 'Remote attendance request not found.')
    if (remoteRequest.employee_id !== currentUser.id) throw new ApiError(403, 'You can only cancel your own remote attendance requests.')
    if (remoteRequest.status !== 'pending') throw new ApiError(409, 'Only pending remote attendance requests can be cancelled.')
    const deleted = database.prepare(
      "DELETE FROM remote_attendance_requests WHERE id=? AND employee_id=? AND status='pending'",
    ).run(remoteRequestId, currentUser.id)
    if (!deleted.changes) throw new ApiError(409, 'This remote attendance request is no longer pending.')
    audit(request, 'Cancelled remote attendance request', 'Attendance', remoteRequestId)
    return { cancelled: true }
  }).immediate()
}

const queues = {
  corrections: {
    table: 'attendance_corrections',
    fields: `r.attendance_record_id AS attendanceRecordId, r.original_date AS originalDate,
      r.original_time AS originalTime, r.original_event_type AS originalEventType,
      r.corrected_date AS correctedDate, r.corrected_time AS correctedTime,
      r.paired_attendance_record_id AS pairedAttendanceRecordId,
      r.paired_original_date AS pairedOriginalDate, r.paired_original_time AS pairedOriginalTime,
      r.paired_original_event_type AS pairedOriginalEventType,
      r.paired_corrected_date AS pairedCorrectedDate, r.paired_corrected_time AS pairedCorrectedTime,
      r.reason`,
  },
  remote: {
    table: 'remote_attendance_requests',
    fields: `r.start_date AS startDate, r.start_time AS startTime, r.end_date AS endDate,
      r.end_time AS endTime, r.remark`,
  },
}

export type Queue = keyof typeof queues

export function getRequests(queue: Queue, employeeId?: string, requestId?: string) {
  const { fields, table } = queues[queue]
  return database.prepare(`SELECT r.id, r.employee_id AS employeeId, e.name AS employee,
      r.status, r.created_at AS createdAt, r.reviewer_id AS reviewerId,
      r.decided_at AS decidedAt, ${fields}
    FROM ${table} r JOIN employees e ON e.id = r.employee_id
    WHERE (@employeeId IS NULL OR r.employee_id = @employeeId) AND (@requestId IS NULL OR r.id = @requestId)
    ORDER BY r.created_at DESC, r.rowid DESC`).all({ employeeId: employeeId ?? null, requestId: requestId ?? null })
}

function applyCorrection(employeeId: string, correctionRequestId: string) {
  const correction = database.prepare(`SELECT attendance_record_id AS attendanceRecordId,
    original_date AS originalDate, original_time AS originalTime, original_event_type AS originalEventType,
    corrected_date AS correctedDate, corrected_time AS correctedTime,
    paired_attendance_record_id AS pairedAttendanceRecordId,
    paired_original_date AS pairedOriginalDate, paired_original_time AS pairedOriginalTime,
    paired_original_event_type AS pairedOriginalEventType,
    paired_corrected_date AS pairedCorrectedDate, paired_corrected_time AS pairedCorrectedTime
    FROM attendance_corrections WHERE id = ? AND employee_id = ?`).get(correctionRequestId, employeeId) as
    CorrectionInput & { originalDate: string; originalTime: string; originalEventType: EventType;
      pairedOriginalDate: string | null; pairedOriginalTime: string | null; pairedOriginalEventType: EventType | null }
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
  const update = database.prepare('UPDATE attendance_events SET work_date = ?, event_time = ? WHERE id = ? AND employee_id = ?')
  update.run(correction.correctedDate, correction.correctedTime + ':00.000', targets[0].event.id, employeeId)
  if (targets[1]) update.run(correction.pairedCorrectedDate, correction.pairedCorrectedTime + ':00.000', targets[1].event.id, employeeId)
}

function revertCorrection(employeeId: string, correctionRequestId: string) {
  const correction = database.prepare(`SELECT attendance_record_id AS attendanceRecordId,
    original_date AS originalDate, original_time AS originalTime,
    corrected_date AS correctedDate, corrected_time AS correctedTime,
    paired_attendance_record_id AS pairedAttendanceRecordId,
    paired_original_date AS pairedOriginalDate, paired_original_time AS pairedOriginalTime,
    paired_original_event_type AS pairedOriginalEventType,
    paired_corrected_date AS pairedCorrectedDate, paired_corrected_time AS pairedCorrectedTime
    FROM attendance_corrections WHERE id = ? AND employee_id = ? AND status = 'approved'`).get(correctionRequestId, employeeId) as
    (CorrectionInput & { originalDate: string; originalTime: string; pairedOriginalDate: string | null;
      pairedOriginalTime: string | null; pairedOriginalEventType: EventType | null }) | undefined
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
  const update = database.prepare('UPDATE attendance_events SET work_date = ?, event_time = ? WHERE id = ? AND employee_id = ?')
  update.run(correction.originalDate, correction.originalTime, currentTargets.targets[0].event.id, employeeId)
  if (currentTargets.targets[1]) update.run(correction.pairedOriginalDate, correction.pairedOriginalTime, currentTargets.targets[1].event.id, employeeId)
}

export function decideRequest(request: Request, queue: Queue, requestId: string, status: 'approved' | 'rejected') {
  const reviewingUser = getAuthenticatedUser(request)
  const { table } = queues[queue]
  database.transaction(() => {
    const requestRecord = database.prepare(`SELECT employee_id, status FROM ${table} WHERE id = ?`).get(requestId) as
      { employee_id: string; status: string } | undefined
    if (!requestRecord) throw new ApiError(404, 'Request not found.')
    const revokingApproval = (queue === 'corrections' || queue === 'remote') && requestRecord.status === 'approved' && status === 'rejected'
    if (!revokingApproval && requestRecord.status !== 'pending') throw new ApiError(409, 'This request has already been reviewed.')

    if (revokingApproval && queue === 'corrections') revertCorrection(requestRecord.employee_id, requestId)
    else if (queue === 'corrections' && status === 'approved') applyCorrection(requestRecord.employee_id, requestId)
    database.prepare(`UPDATE ${table} SET status = ?, reviewer_id = ?, decided_at = ? WHERE id = ?`)
      .run(status, reviewingUser.id, new Date().toISOString(), requestId)
    const subject = queue === 'corrections' ? 'Attendance correction' : 'Remote attendance'
    audit(request, revokingApproval ? `${subject} approval revoked` : `${subject} ${status}`, 'Attendance', requestId)
  }).immediate()
}
