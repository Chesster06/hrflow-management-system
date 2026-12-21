import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { getAuthenticatedUser, ApiError, audit, requirePermission } from '../services/Access.js'
import { readAttachment } from '../services/RequestAttachments.js'
import { submitLeave, submitOvertime, submitReimbursement } from '../services/RequestSubmissions.js'

const router = Router()
const decision = z.strictObject({ status: z.enum(['approved', 'rejected']) })

// Only these fixed definitions supply SQL identifiers and projections.
const workflows = [
  {
    path: '/requests/leave', table: 'leave_requests', permission: 'leave-approval',
    module: 'Leave', prefix: 'LV', submit: submitLeave, parent: 'leave_id',
    revokeSubject: 'leave',
    fields: 'r.leave_type AS leaveType, r.start_date AS startDate, r.end_date AS endDate, r.days, r.reason',
  },
  {
    path: '/requests/reimbursement', table: 'reimbursement_claims', permission: 'reimbursement-approval',
    module: 'Reimbursement', prefix: 'CLM', submit: submitReimbursement, parent: 'claim_id',
    revokeSubject: 'reimbursement claims',
    fields: 'r.claim_type AS claimType, r.expense_date AS expenseDate, r.amount_sen AS amountSen, r.description',
  },
  {
    path: '/requests/overtime', table: 'overtime_requests', permission: 'ot-approval',
    module: 'Overtime', prefix: 'OT', submit: submitOvertime, parent: null,
    revokeSubject: 'overtime requests',
    fields: 'r.work_date AS workDate, r.start_time AS startTime, r.end_time AS endTime, r.minutes, r.reason',
  },
] as const

type Row = { attachments: string }

function withAttachments(row: Row) {
  return { ...row, attachments: JSON.parse(row.attachments) }
}

for (const workflow of workflows) {
  const { path, table, permission, parent } = workflow
  const files = parent ? `(
    SELECT json_group_array(json_object('id', id, 'name', name, 'type', mime_type, 'size', length(content)))
    FROM request_attachments WHERE ${parent} = r.id
  )` : "'[]'"
  const select = `
    SELECT r.id, r.employee_id AS employeeId, e.name AS employee, r.created_at AS createdAt, r.status,
           r.reviewer_id AS reviewerId, r.decided_at AS decidedAt, ${workflow.fields}, ${files} AS attachments
    FROM ${table} r JOIN employees e ON e.id = r.employee_id
  `
  const order = ' ORDER BY r.created_at DESC, r.rowid DESC'
  const readRequest = (requestId: string) => withAttachments(database.prepare(select + ' WHERE r.id = ?').get(requestId) as Row)

  router.get(path, (request, response) => {
    const currentUser = getAuthenticatedUser(request)
    const rows = database.prepare(select + ' WHERE r.employee_id = ?' + order).all(currentUser.id) as Row[]
    response.json(rows.map(withAttachments))
  })

  router.get(path + '/review', (request, response) => {
    requirePermission(getAuthenticatedUser(request), permission)
    const rows = database.prepare(select + order).all() as Row[]
    response.json(rows.map(withAttachments))
  })

  router.post(path, (request, response) => {
    const currentUser = getAuthenticatedUser(request)
    const requestId = workflow.prefix + '-' + randomBytes(8).toString('hex')
    const createdRequest = database.transaction(() => {
      workflow.submit({ requestId, employeeId: currentUser.id, createdAt: new Date().toISOString(), body: request.body })
      audit(request, 'Submitted request', workflow.module, requestId)
      return readRequest(requestId)
    }).immediate()
    response.status(201).json(createdRequest)
  })

  router.post(`${path}/:id/decision` as const, (request, response) => {
    const currentUser = getAuthenticatedUser(request)
    requirePermission(currentUser, permission)
    const { status } = decision.parse(request.body)
    const requestId = request.params.id
    const updatedRequest = database.transaction(() => {
      const requestOwner = database.prepare(`SELECT employee_id FROM ${table} WHERE id = ?`).get(requestId) as
        { employee_id: string } | undefined
      if (!requestOwner) throw new ApiError(404, 'Request not found.')
      const update = database.prepare(`
        UPDATE ${table} SET status = ?, reviewer_id = ?, decided_at = ? WHERE id = ? AND status = 'pending'
      `).run(status, currentUser.id, new Date().toISOString(), requestId)
      if (!update.changes) throw new ApiError(409, 'This request has already been reviewed.')
      audit(request, status === 'approved' ? 'Approved request' : 'Rejected request', workflow.module, requestId)
      return readRequest(requestId)
    }).immediate()
    response.json(updatedRequest)
  })

  router.post(`${path}/:id/revoke` as const, (request, response) => {
    const currentUser = getAuthenticatedUser(request)
    requirePermission(currentUser, permission)
    const requestId = request.params.id
    const updatedRequest = database.transaction(() => {
      const update = database.prepare(`
        UPDATE ${table} SET status = 'rejected', reviewer_id = ?, decided_at = ?
        WHERE id = ? AND status = 'approved'
      `).run(currentUser.id, new Date().toISOString(), requestId)
      if (!update.changes) throw new ApiError(409, `Only approved ${workflow.revokeSubject} can be revoked.`)
      audit(request, `Revoked ${workflow.module.toLowerCase()} approval`, workflow.module, requestId)
      return readRequest(requestId)
    }).immediate()
    response.json(updatedRequest)
  })

  if (table === 'leave_requests') {
    router.post('/requests/leave/:id/cancel', (request, response) => {
      const currentUser = getAuthenticatedUser(request)
      const requestId = request.params.id
      const wasCancelled = database.transaction(() => {
        const leaveRequest = database.prepare('SELECT employee_id, status FROM leave_requests WHERE id = ?').get(requestId) as
          { employee_id: string; status: string } | undefined
        if (!leaveRequest) throw new ApiError(404, 'Leave request not found.')
        if (leaveRequest.employee_id !== currentUser.id) throw new ApiError(403, 'You can only cancel your own leave requests.')
        if (leaveRequest.status !== 'pending') throw new ApiError(409, 'Only pending leave requests can be cancelled.')
        database.prepare('DELETE FROM request_attachments WHERE leave_id = ?').run(requestId)
        const deleted = database.prepare('DELETE FROM leave_requests WHERE id = ? AND employee_id = ? AND status = ?')
          .run(requestId, currentUser.id, 'pending')
        if (!deleted.changes) throw new ApiError(409, 'This leave request is no longer pending.')
        audit(request, 'Cancelled leave request', workflow.module, requestId)
        return true
      }).immediate()
      response.json({ cancelled: wasCancelled })
    })
  }

  if (table === 'overtime_requests') {
    router.post('/requests/overtime/:id/cancel', (request, response) => {
      const currentUser = getAuthenticatedUser(request)
      const requestId = request.params.id
      const wasCancelled = database.transaction(() => {
        const overtimeRequest = database.prepare('SELECT employee_id, status FROM overtime_requests WHERE id = ?').get(requestId) as
          { employee_id: string; status: string } | undefined
        if (!overtimeRequest) throw new ApiError(404, 'Overtime request not found.')
        if (overtimeRequest.employee_id !== currentUser.id) throw new ApiError(403, 'You can only cancel your own overtime requests.')
        if (overtimeRequest.status !== 'pending') throw new ApiError(409, 'Only pending overtime requests can be cancelled.')
        const deleted = database.prepare('DELETE FROM overtime_requests WHERE id = ? AND employee_id = ? AND status = ?')
          .run(requestId, currentUser.id, 'pending')
        if (!deleted.changes) throw new ApiError(409, 'This overtime request is no longer pending.')
        audit(request, 'Cancelled overtime request', workflow.module, requestId)
        return true
      }).immediate()
      response.json({ cancelled: wasCancelled })
    })
  }
}

router.get('/requests/attachments/:id', (request, response) => {
  const file = readAttachment(getAuthenticatedUser(request), request.params.id)
  response.set('Cache-Control', 'private, no-store')
  response.set('X-Content-Type-Options', 'nosniff')
  response.attachment(file.name).type(file.type).send(file.content)
})

export default router
