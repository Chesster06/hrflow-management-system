import { database } from '../../../database/Database.js'

export type EventType = 'in' | 'out'
export type DateRange = { startDate: string; endDate: string }
export type AttendanceEvent = {
  id: string; employeeId: string; eventType: EventType; date: string; time: string
}
export type SequencedEvent = AttendanceEvent & { sequence: number }
export type AttendanceQueue = 'corrections' | 'remote'
export type AttendanceCorrection = {
  attendanceRecordId: string; correctedDate: string; correctedTime: string
  pairedAttendanceRecordId?: string; pairedCorrectedDate?: string; pairedCorrectedTime?: string
  originalDate: string; originalTime: string; originalEventType: EventType
  pairedOriginalDate: string | null; pairedOriginalTime: string | null; pairedOriginalEventType: EventType | null
}

const eventColumns = 'id, employee_id AS employeeId, event_type AS eventType, work_date AS date, event_time AS time'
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

export function inAttendanceTransaction<T>(operation: () => T, immediate = false): T {
  const transaction = database.transaction(operation)
  return immediate ? transaction.immediate() : transaction()
}

export function findLatestAttendanceEvent(employeeId: string) {
  return database.prepare(`SELECT event_type AS eventType, created_at AS recordedAt FROM attendance_events
    WHERE employee_id = ? ORDER BY sequence DESC LIMIT 1`).get(employeeId) as
    { eventType: EventType; recordedAt: string } | undefined
}

export function listAttendanceEvents(employeeId: string, range: DateRange): AttendanceEvent[] {
  return database.prepare(`SELECT ${eventColumns} FROM attendance_events
    WHERE employee_id = ? AND work_date BETWEEN ? AND ? ORDER BY sequence`)
    .all(employeeId, range.startDate, range.endDate) as AttendanceEvent[]
}

export function insertAttendanceEvent(event: {
  id: string; employeeId: string; eventType: EventType; date: string; time: string; recordedAt: string
}) {
  database.prepare(`INSERT INTO attendance_events(id, employee_id, event_type, work_date, event_time, created_at)
    VALUES (?, ?, ?, ?, ?, ?)`).run(event.id, event.employeeId, event.eventType, event.date, event.time, event.recordedAt)
}

export function findCorrectionEvent(employeeId: string, attendanceRecordId: string): SequencedEvent | undefined {
  return database.prepare(`SELECT ${eventColumns}, sequence FROM attendance_events
    WHERE employee_id = ? AND id = ?`).get(employeeId, attendanceRecordId) as SequencedEvent | undefined
}

export function hasPendingCorrection(employeeId: string, firstEventId: string, secondEventId: string): boolean {
  return Boolean(database.prepare(`SELECT 1 FROM attendance_corrections
    WHERE employee_id = ? AND status = 'pending'
      AND (attendance_record_id IN (?, ?) OR paired_attendance_record_id IN (?, ?)) LIMIT 1`)
    .get(employeeId, firstEventId, secondEventId, firstEventId, secondEventId))
}

export function insertAttendanceCorrection(correction: {
  id: string; employeeId: string; primary: SequencedEvent; paired?: SequencedEvent;
  correctedDate: string; correctedTime: string; pairedCorrectedDate?: string;
  pairedCorrectedTime?: string; reason: string
}): boolean {
  const insertResult = database.prepare(`INSERT INTO attendance_corrections (
    id, employee_id, attendance_record_id, original_date, original_time, original_event_type,
    corrected_date, corrected_time, paired_attendance_record_id, paired_original_date,
    paired_original_time, paired_original_event_type, paired_corrected_date, paired_corrected_time, reason
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(attendance_record_id) WHERE status = 'pending' DO NOTHING`)
    .run(correction.id, correction.employeeId, correction.primary.id, correction.primary.date,
      correction.primary.time, correction.primary.eventType, correction.correctedDate, correction.correctedTime,
      correction.paired?.id ?? null, correction.paired?.date ?? null, correction.paired?.time ?? null,
      correction.paired?.eventType ?? null, correction.pairedCorrectedDate ?? null,
      correction.pairedCorrectedTime ?? null, correction.reason)
  return Boolean(insertResult.changes)
}

export function insertRemoteAttendanceRequest(request: {
  id: string; employeeId: string; startDate: string; startTime: string; endDate: string; endTime: string; remark: string
}): boolean {
  const inserted = database.prepare(`INSERT INTO remote_attendance_requests
    (id, employee_id, start_date, start_time, end_date, end_time, remark)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(employee_id, start_date, start_time, end_date, end_time) WHERE status <> 'rejected' DO NOTHING`)
    .run(request.id, request.employeeId, request.startDate, request.startTime, request.endDate, request.endTime, request.remark)
  return Boolean(inserted.changes)
}

export function findRemoteAttendanceOwner(requestId: string) {
  return database.prepare('SELECT employee_id, status FROM remote_attendance_requests WHERE id=?').get(requestId) as
    { employee_id: string; status: string } | undefined
}

export function deletePendingRemoteAttendance(requestId: string, employeeId: string): boolean {
  return Boolean(database.prepare("DELETE FROM remote_attendance_requests WHERE id=? AND employee_id=? AND status='pending'")
    .run(requestId, employeeId).changes)
}

export function listAttendanceRequests(queue: AttendanceQueue, employeeId?: string, requestId?: string) {
  const { fields, table } = queues[queue]
  return database.prepare(`SELECT r.id, r.employee_id AS employeeId, e.name AS employee,
      r.status, r.created_at AS createdAt, r.reviewer_id AS reviewerId,
      r.decided_at AS decidedAt, ${fields}
    FROM ${table} r JOIN employees e ON e.id = r.employee_id
    WHERE (@employeeId IS NULL OR r.employee_id = @employeeId) AND (@requestId IS NULL OR r.id = @requestId)
    ORDER BY r.created_at DESC, r.rowid DESC`).all({ employeeId: employeeId ?? null, requestId: requestId ?? null })
}

export function readCorrectionForApproval(employeeId: string, correctionRequestId: string): AttendanceCorrection {
  return database.prepare(`SELECT attendance_record_id AS attendanceRecordId,
    original_date AS originalDate, original_time AS originalTime, original_event_type AS originalEventType,
    corrected_date AS correctedDate, corrected_time AS correctedTime,
    paired_attendance_record_id AS pairedAttendanceRecordId,
    paired_original_date AS pairedOriginalDate, paired_original_time AS pairedOriginalTime,
    paired_original_event_type AS pairedOriginalEventType,
    paired_corrected_date AS pairedCorrectedDate, paired_corrected_time AS pairedCorrectedTime
    FROM attendance_corrections WHERE id = ? AND employee_id = ?`).get(correctionRequestId, employeeId) as AttendanceCorrection
}

export function readApprovedCorrection(employeeId: string, correctionRequestId: string): AttendanceCorrection | undefined {
  return database.prepare(`SELECT attendance_record_id AS attendanceRecordId,
    original_date AS originalDate, original_time AS originalTime,
    corrected_date AS correctedDate, corrected_time AS correctedTime,
    paired_attendance_record_id AS pairedAttendanceRecordId,
    paired_original_date AS pairedOriginalDate, paired_original_time AS pairedOriginalTime,
    paired_original_event_type AS pairedOriginalEventType,
    paired_corrected_date AS pairedCorrectedDate, paired_corrected_time AS pairedCorrectedTime
    FROM attendance_corrections WHERE id = ? AND employee_id = ? AND status = 'approved'`)
    .get(correctionRequestId, employeeId) as AttendanceCorrection | undefined
}

export function updateAttendanceEventTime(employeeId: string, eventId: string, date: string, time: string) {
  return database.prepare('UPDATE attendance_events SET work_date = ?, event_time = ? WHERE id = ? AND employee_id = ?')
    .run(date, time, eventId, employeeId)
}

export function findAttendanceRequest(queue: AttendanceQueue, requestId: string) {
  const { table } = queues[queue]
  return database.prepare(`SELECT employee_id, status FROM ${table} WHERE id = ?`).get(requestId) as
    { employee_id: string; status: string } | undefined
}

export function setAttendanceRequestStatus(queue: AttendanceQueue, requestId: string, status: string, reviewerId: string, decidedAt: string) {
  const { table } = queues[queue]
  database.prepare(`UPDATE ${table} SET status = ?, reviewer_id = ?, decided_at = ? WHERE id = ?`)
    .run(status, reviewerId, decidedAt, requestId)
}

export function findPreviousAttendanceEvent(employeeId: string, startDate: string) {
  return database.prepare(`SELECT event_type, work_date, event_time FROM attendance_events
    WHERE employee_id = ? AND work_date < ? ORDER BY work_date DESC, sequence DESC LIMIT 1`)
    .get(employeeId, startDate) as { event_type: string; work_date: string; event_time: string } | undefined
}

export function findNextAttendanceEventType(employeeId: string, endDate: string) {
  return database.prepare(`SELECT event_type FROM attendance_events
    WHERE employee_id = ? AND work_date > ? ORDER BY work_date, sequence LIMIT 1`)
    .pluck().get(employeeId, endDate)
}

export function listApprovedOvertimeMinutes(employeeId: string, range: DateRange) {
  return database.prepare(`SELECT work_date, SUM(minutes) AS minutes FROM overtime_requests
    WHERE employee_id = ? AND status = 'approved' AND work_date BETWEEN ? AND ? GROUP BY work_date`)
    .all(employeeId, range.startDate, range.endDate) as { work_date: string; minutes: number }[]
}
