import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { actorOf, ApiError, audit, can, localDate, type Actor } from '../services/Access.js'

const router = Router()
const queues = [
  { table: 'attendance_corrections', label: 'Attendance correction', page: 'correction-approval', ownPage: 'attendance-correction' },
  { table: 'remote_attendance_requests', label: 'Remote attendance', page: 'remote-attendance-approval', ownPage: 'remote-attendance' },
  { table: 'leave_requests', label: 'Leave', page: 'leave-approval', ownPage: 'annual-leave' },
  { table: 'reimbursement_claims', label: 'Reimbursement', page: 'reimbursement-approval', ownPage: 'reimbursement-list' },
  { table: 'overtime_requests', label: 'Overtime', page: 'ot-approval', ownPage: 'ot-allowance' },
]

type Notification = { id: string; message: string; page: string; createdAt: string }

function pendingReviews(actor: Actor): Notification[] {
  return queues.filter(queue => can(actor, queue.page)).flatMap(queue => {
    const pending = database.prepare(`
      SELECT count(*) AS total, max(created_at) AS latest FROM ${queue.table}
      WHERE status='pending' AND employee_id<>?
    `).get(actor.id) as { total: number; latest: string }
    if (!pending.total) return []
    return [{ id: queue.page, message: queue.label + ' awaiting review (' + pending.total + ')',
      page: queue.page, createdAt: pending.latest }]
  })
}

router.get('/notifications', (request, response) => {
  const actor = actorOf(request)
  const updates = queues.flatMap(queue => database.prepare(`
    SELECT id, ? || ' ' || status AS message, ${queue.table === 'leave_requests' ? 'leave_type' : '@page'} AS page,
      decided_at AS createdAt FROM ${queue.table}
    WHERE employee_id=@employeeId AND status<>'pending' ORDER BY decided_at DESC LIMIT 5
  `).all({ employeeId: actor.id, page: queue.ownPage }, queue.label) as Notification[])
  const payslips = database.prepare(`
    SELECT id, 'Payslip available for ' || period AS message, 'payslip' AS page,
      strftime('%Y-%m-%dT%H:%M:%SZ',published_at) AS createdAt
    FROM payslips WHERE employee_id=? ORDER BY published_at DESC LIMIT 3
  `).all(actor.id) as Notification[]
  const recent = updates.concat(payslips).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8)
  response.json([...pendingReviews(actor), ...recent])
})

router.get('/dashboard', (request, response) => {
  const actor = actorOf(request)
  const attendance = database.prepare(`
    SELECT event_type AS type, substr(event_time,1,5) AS time FROM attendance_events
    WHERE employee_id=? AND work_date=? ORDER BY sequence DESC LIMIT 5
  `).all(actor.id, localDate())
  const announcements = database.prepare(`
    SELECT id,message,created_at AS createdAt FROM announcements ORDER BY created_at DESC,rowid DESC LIMIT 5
  `).all()
  const activity = database.prepare(`
    SELECT id,action,module,created_at AS createdAt FROM audit_log WHERE employee_id=? ORDER BY id DESC LIMIT 5
  `).all(actor.id)
  response.json({ attendance, pending: pendingReviews(actor), announcements, activity })
})

router.post('/announcements', (request, response) => {
  const actor = actorOf(request)
  if (actor.role !== 'admin') throw new ApiError(403, 'Only administrators can post announcements.')
  const { message } = z.strictObject({ message: z.string().trim().min(1).max(500) }).parse(request.body)
  const id = randomUUID()
  database.transaction(() => {
    database.prepare('INSERT INTO announcements(id,message,author_id) VALUES (?,?,?)').run(id, message, actor.id)
    audit(request, 'Posted announcement', 'Dashboard', id)
  })()
  response.status(201).json({ id })
})

router.delete('/announcements/:id', (request, response) => {
  if (actorOf(request).role !== 'admin') throw new ApiError(403, 'Only administrators can remove announcements.')
  database.transaction(() => {
    const deleted = database.prepare('DELETE FROM announcements WHERE id=?').run(request.params.id)
    if (!deleted.changes) throw new ApiError(404, 'Announcement no longer exists.')
    audit(request, 'Removed announcement', 'Dashboard', request.params.id)
  })()
  response.sendStatus(204)
})

export default router
