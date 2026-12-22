import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { getAuthenticatedUser, ApiError, audit, requirePermission } from '../../../shared/Access.js'
import { readAttachment } from '../services/RequestAttachments.js'
import { submitLeave, submitOvertime, submitReimbursement } from '../services/RequestSubmissions.js'
import {
  decideRequest, deletePendingRequest, findRequest, findRequestEmployeeAndStatus,
  inRequestTransaction, listEmployeeRequests, listRequestsForReview, revokeRequest,
  type RequestListRow,
} from '../repositories/RequestRepository.js'

const router = Router()
const decision = z.strictObject({ status: z.enum(['approved', 'rejected']) })

// Only these fixed definitions supply SQL identifiers and projections.
const workflows = [
  {
    path: '/requests/leave', kind: 'leave', permission: 'leave-approval',
    module: 'Leave', prefix: 'LV', submit: submitLeave,
    revokeSubject: 'leave',
  },
  {
    path: '/requests/reimbursement', kind: 'reimbursement', permission: 'reimbursement-approval',
    module: 'Reimbursement', prefix: 'CLM', submit: submitReimbursement,
    revokeSubject: 'reimbursement claims',
  },
  {
    path: '/requests/overtime', kind: 'overtime', permission: 'ot-approval',
    module: 'Overtime', prefix: 'OT', submit: submitOvertime,
    revokeSubject: 'overtime requests',
  },
] as const

type Row = RequestListRow

function withAttachments(row: Row) {
  return { ...row, attachments: JSON.parse(row.attachments) }
}

for (const workflow of workflows) {
  const { path, kind, permission } = workflow
  const readRequest = (requestId: string) => withAttachments(findRequest(kind, requestId) as Row)

  router.get(path, (request, response) => {
    const currentUser = getAuthenticatedUser(request)
    const rows = listEmployeeRequests(kind, currentUser.id)
    response.json(rows.map(withAttachments))
  })

  router.get(path + '/review', (request, response) => {
    requirePermission(getAuthenticatedUser(request), permission)
    const rows = listRequestsForReview(kind)
    response.json(rows.map(withAttachments))
  })

  router.post(path, (request, response) => {
    const currentUser = getAuthenticatedUser(request)
    const requestId = workflow.prefix + '-' + randomBytes(8).toString('hex')
    const createdRequest = inRequestTransaction(() => {
      workflow.submit({ requestId, employeeId: currentUser.id, createdAt: new Date().toISOString(), body: request.body })
      audit(request, 'Submitted request', workflow.module, requestId)
      return readRequest(requestId)
    }, true)
    response.status(201).json(createdRequest)
  })

  router.post(`${path}/:id/decision` as const, (request, response) => {
    const currentUser = getAuthenticatedUser(request)
    requirePermission(currentUser, permission)
    const { status } = decision.parse(request.body)
    const requestId = request.params.id
    const updatedRequest = inRequestTransaction(() => {
      const requestOwner = findRequestEmployeeAndStatus(kind, requestId)
      if (!requestOwner) throw new ApiError(404, 'Request not found.')
      if (!decideRequest(kind, requestId, status, currentUser.id, new Date().toISOString())) {
        throw new ApiError(409, 'This request has already been reviewed.')
      }
      audit(request, status === 'approved' ? 'Approved request' : 'Rejected request', workflow.module, requestId)
      return readRequest(requestId)
    }, true)
    response.json(updatedRequest)
  })

  router.post(`${path}/:id/revoke` as const, (request, response) => {
    const currentUser = getAuthenticatedUser(request)
    requirePermission(currentUser, permission)
    const requestId = request.params.id
    const updatedRequest = inRequestTransaction(() => {
      if (!revokeRequest(kind, requestId, currentUser.id, new Date().toISOString())) {
        throw new ApiError(409, `Only approved ${workflow.revokeSubject} can be revoked.`)
      }
      audit(request, `Revoked ${workflow.module.toLowerCase()} approval`, workflow.module, requestId)
      return readRequest(requestId)
    }, true)
    response.json(updatedRequest)
  })

  if (kind === 'leave') {
    router.post('/requests/leave/:id/cancel', (request, response) => {
      const currentUser = getAuthenticatedUser(request)
      const requestId = request.params.id
      const wasCancelled = inRequestTransaction(() => {
        const leaveRequest = findRequestEmployeeAndStatus(kind, requestId)
        if (!leaveRequest) throw new ApiError(404, 'Leave request not found.')
        if (leaveRequest.employee_id !== currentUser.id) throw new ApiError(403, 'You can only cancel your own leave requests.')
        if (leaveRequest.status !== 'pending') throw new ApiError(409, 'Only pending leave requests can be cancelled.')
        if (!deletePendingRequest(kind, requestId, currentUser.id)) {
          throw new ApiError(409, 'This leave request is no longer pending.')
        }
        audit(request, 'Cancelled leave request', workflow.module, requestId)
        return true
      }, true)
      response.json({ cancelled: wasCancelled })
    })
  }

  if (kind === 'overtime') {
    router.post('/requests/overtime/:id/cancel', (request, response) => {
      const currentUser = getAuthenticatedUser(request)
      const requestId = request.params.id
      const wasCancelled = inRequestTransaction(() => {
        const overtimeRequest = findRequestEmployeeAndStatus(kind, requestId)
        if (!overtimeRequest) throw new ApiError(404, 'Overtime request not found.')
        if (overtimeRequest.employee_id !== currentUser.id) throw new ApiError(403, 'You can only cancel your own overtime requests.')
        if (overtimeRequest.status !== 'pending') throw new ApiError(409, 'Only pending overtime requests can be cancelled.')
        if (!deletePendingRequest(kind, requestId, currentUser.id)) {
          throw new ApiError(409, 'This overtime request is no longer pending.')
        }
        audit(request, 'Cancelled overtime request', workflow.module, requestId)
        return true
      }, true)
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
