import { database } from '../../../database/Database.js'

export type RequestQueue = {
  table: 'attendance_corrections' | 'remote_attendance_requests' | 'leave_requests' |
    'reimbursement_claims' | 'overtime_requests'
  label: string
  page: string
  ownPage: string
}

export type Notification = { id: string; message: string; page: string; createdAt: string }

export function inWorkspaceTransaction<T>(operation: () => T): T {
  return database.transaction(operation)()
}

export function readPendingQueueCount(queue: RequestQueue) {
  return database.prepare(`
    SELECT count(*) AS total, max(created_at) AS latest FROM ${queue.table} WHERE status='pending'
  `).get() as { total: number; latest: string }
}

export function listSettledRequestNotifications(employeeId: string, queues: RequestQueue[]): Notification[] {
  return queues.flatMap(queue => database.prepare(`
    SELECT id, ? || ' ' || status AS message, ${queue.table === 'leave_requests' ? 'leave_type' : '@page'} AS page,
      decided_at AS createdAt FROM ${queue.table}
    WHERE employee_id=@employeeId AND status<>'pending' ORDER BY decided_at DESC LIMIT 5
  `).all({ employeeId, page: queue.ownPage }, queue.label) as Notification[])
}

export function listRecentPayslipNotifications(employeeId: string): Notification[] {
  return database.prepare(`
    SELECT id, 'Payslip available for ' || period AS message, 'payslip' AS page,
      strftime('%Y-%m-%dT%H:%M:%SZ',published_at) AS createdAt
    FROM payslips WHERE employee_id=? ORDER BY published_at DESC LIMIT 3
  `).all(employeeId) as Notification[]
}

export function readDashboardSnapshot(employeeId: string, workDate: string) {
  const attendance = database.prepare(`
    SELECT event_type AS type, substr(event_time,1,5) AS time FROM attendance_events
    WHERE employee_id=? AND work_date=? ORDER BY sequence DESC LIMIT 5
  `).all(employeeId, workDate)
  const announcements = database.prepare(`
    SELECT id,message,created_at AS createdAt FROM announcements ORDER BY created_at DESC,rowid DESC LIMIT 5
  `).all()
  const activity = database.prepare(`
    SELECT id,action,module,created_at AS createdAt FROM audit_log WHERE employee_id=? ORDER BY id DESC LIMIT 5
  `).all(employeeId)
  return { attendance, announcements, activity }
}

export function insertAnnouncement(id: string, message: string, authorId: string) {
  database.prepare('INSERT INTO announcements(id,message,author_id) VALUES (?,?,?)').run(id, message, authorId)
}

export function deleteAnnouncement(id: string): boolean {
  return Boolean(database.prepare('DELETE FROM announcements WHERE id=?').run(id).changes)
}
