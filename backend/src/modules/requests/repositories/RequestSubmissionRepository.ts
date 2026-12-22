import { database } from '../../../database/Database.js'

export function leavePeriodOverlaps(employeeId: string, endDate: string, startDate: string): boolean {
  return Boolean(database.prepare(`
    SELECT 1 FROM leave_requests WHERE employee_id = ? AND status <> 'rejected'
      AND start_date <= ? AND end_date >= ?
  `).get(employeeId, endDate, startDate))
}

export function insertLeaveSubmission(record: {
  requestId: string; employeeId: string; createdAt: string; leaveType: string
  startDate: string; endDate: string; days: number; reason: string
}) {
  database.prepare(`
    INSERT INTO leave_requests (id, employee_id, created_at, leave_type, start_date, end_date, days, reason)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(record.requestId, record.employeeId, record.createdAt, record.leaveType,
    record.startDate, record.endDate, record.days, record.reason)
}

export function insertReimbursementSubmission(record: {
  requestId: string; employeeId: string; createdAt: string; claimType: string
  expenseDate: string; amountSen: number; description: string
}) {
  database.prepare(`
    INSERT INTO reimbursement_claims (id, employee_id, created_at, claim_type, expense_date, amount_sen, description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(record.requestId, record.employeeId, record.createdAt, record.claimType,
    record.expenseDate, record.amountSen, record.description)
}

export function overtimePeriodOverlaps(employeeId: string, workDate: string, endTime: string, startTime: string): boolean {
  return Boolean(database.prepare(`
    SELECT 1 FROM overtime_requests WHERE employee_id = ? AND work_date = ? AND status <> 'rejected'
      AND start_time < ? AND end_time > ?
  `).get(employeeId, workDate, endTime, startTime))
}

export function insertOvertimeSubmission(record: {
  requestId: string; employeeId: string; createdAt: string; workDate: string
  startTime: string; endTime: string; minutes: number; reason: string
}) {
  database.prepare(`
    INSERT INTO overtime_requests (id, employee_id, created_at, work_date, start_time, end_time, minutes, reason)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(record.requestId, record.employeeId, record.createdAt, record.workDate,
    record.startTime, record.endTime, record.minutes, record.reason)
}
