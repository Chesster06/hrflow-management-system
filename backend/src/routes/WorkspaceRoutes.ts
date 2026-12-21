import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { getAuthenticatedUser, ApiError, audit, hasPermission, localDate, type AuthenticatedUser } from '../services/Access.js'

const router = Router()
const queues = [
  { table: 'attendance_corrections', label: 'Attendance correction', page: 'correction-approval', ownPage: 'attendance-correction' },
  { table: 'remote_attendance_requests', label: 'Remote attendance', page: 'remote-attendance-approval', ownPage: 'remote-attendance' },
  { table: 'leave_requests', label: 'Leave', page: 'leave-approval', ownPage: 'annual-leave' },
  { table: 'reimbursement_claims', label: 'Reimbursement', page: 'reimbursement-approval', ownPage: 'reimbursement-list' },
  { table: 'overtime_requests', label: 'Overtime', page: 'ot-approval', ownPage: 'ot-allowance' },
]

type Notification = { id: string; message: string; page: string; createdAt: string }

function pendingReviews(currentUser: AuthenticatedUser): Notification[] {
  return queues.filter(queue => hasPermission(currentUser, queue.page)).flatMap(queue => {
    const pending = database.prepare(`
      SELECT count(*) AS total, max(created_at) AS latest FROM ${queue.table}
      WHERE status='pending'
    `).get() as { total: number; latest: string }
    if (!pending.total) return []
    return [{ id: queue.page, message: queue.label + ' awaiting review (' + pending.total + ')',
      page: queue.page, createdAt: pending.latest }]
  })
}

router.get('/notifications', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const updates = queues.flatMap(queue => database.prepare(`
    SELECT id, ? || ' ' || status AS message, ${queue.table === 'leave_requests' ? 'leave_type' : '@page'} AS page,
      decided_at AS createdAt FROM ${queue.table}
    WHERE employee_id=@employeeId AND status<>'pending' ORDER BY decided_at DESC LIMIT 5
  `).all({ employeeId: currentUser.id, page: queue.ownPage }, queue.label) as Notification[])
  const payslips = database.prepare(`
    SELECT id, 'Payslip available for ' || period AS message, 'payslip' AS page,
      strftime('%Y-%m-%dT%H:%M:%SZ',published_at) AS createdAt
    FROM payslips WHERE employee_id=? ORDER BY published_at DESC LIMIT 3
  `).all(currentUser.id) as Notification[]
  const recent = updates.concat(payslips).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8)
  response.json([...pendingReviews(currentUser), ...recent])
})

router.get('/dashboard', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const attendance = database.prepare(`
    SELECT event_type AS type, substr(event_time,1,5) AS time FROM attendance_events
    WHERE employee_id=? AND work_date=? ORDER BY sequence DESC LIMIT 5
  `).all(currentUser.id, localDate())
  const announcements = database.prepare(`
    SELECT id,message,created_at AS createdAt FROM announcements ORDER BY created_at DESC,rowid DESC LIMIT 5
  `).all()
  const activity = database.prepare(`
    SELECT id,action,module,created_at AS createdAt FROM audit_log WHERE employee_id=? ORDER BY id DESC LIMIT 5
  `).all(currentUser.id)
  response.json({ attendance, pending: pendingReviews(currentUser), announcements, activity })
})

router.post('/announcements', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  if (currentUser.role !== 'admin') throw new ApiError(403, 'Only administrators can post announcements.')
  const { message } = z.strictObject({ message: z.string().trim().min(1).max(500) }).parse(request.body)
  const announcementId = randomUUID()
  database.transaction(() => {
    database.prepare('INSERT INTO announcements(id,message,author_id) VALUES (?,?,?)').run(announcementId, message, currentUser.id)
    audit(request, 'Posted announcement', 'Dashboard', announcementId)
  })()
  response.status(201).json({ id: announcementId })
})

router.delete('/announcements/:id', (request, response) => {
  if (getAuthenticatedUser(request).role !== 'admin') throw new ApiError(403, 'Only administrators can remove announcements.')
  database.transaction(() => {
    const deleted = database.prepare('DELETE FROM announcements WHERE id=?').run(request.params.id)
    if (!deleted.changes) throw new ApiError(404, 'Announcement no longer exists.')
    audit(request, 'Removed announcement', 'Dashboard', request.params.id)
  })()
  response.sendStatus(204)
})

export default router
