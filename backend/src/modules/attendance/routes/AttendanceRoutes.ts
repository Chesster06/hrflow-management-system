import { Router } from 'express'
import { z } from 'zod'
import { getAuthenticatedUser, requirePermission } from '../../../shared/Access.js'
import { attendanceReport } from '../services/AttendanceReport.js'
import {
  attendanceHistory, cancelRemote, decideRequest, getRequests, recordClockEvent, submitCorrection, submitRemote,
  type Queue,
} from '../services/AttendanceService.js'

const router = Router()
const date = z.iso.date()
const time = z.iso.time({ precision: -1 })
const explanation = z.string().trim().min(1).max(2000)
const range = z.strictObject({ startDate: date, endDate: date })
  .refine(({ startDate, endDate }) => startDate <= endDate, 'The end date must be on or after the start date.')
const clock = z.strictObject({ eventType: z.enum(['in', 'out']) })
const correction = z.strictObject({
  attendanceRecordId: z.string().min(1).max(100), correctedDate: date, correctedTime: time, reason: explanation,
  pairedAttendanceRecordId: z.string().min(1).max(100).optional(),
  pairedCorrectedDate: date.optional(), pairedCorrectedTime: time.optional(),
})
const remote = z.strictObject({
  startDate: date, endDate: date, startTime: time, endTime: time, remark: explanation,
}).refine(period => period.startDate + period.startTime < period.endDate + period.endTime,
  'The remote attendance period must end after it starts.')
const decision = z.strictObject({ status: z.enum(['approved', 'rejected']) })

router.get('/attendance', (request, response) => {
  const period = Object.keys(request.query).length ? range.parse(request.query) : undefined
  response.json(attendanceHistory(getAuthenticatedUser(request).id, period))
})

router.post('/attendance/clock', (request, response) => {
  const { eventType } = clock.parse(request.body)
  response.status(201).json(recordClockEvent(request, eventType))
})

router.get('/attendance/report', (request, response) => {
  response.json(attendanceReport(getAuthenticatedUser(request).id, range.parse(request.query)))
})

router.post('/attendance/corrections', (request, response) => {
  response.status(201).json(submitCorrection(request, correction.parse(request.body)))
})

router.post('/attendance/remote', (request, response) => {
  response.status(201).json(submitRemote(request, remote.parse(request.body)))
})

router.post('/attendance/remote/:id/cancel', (request, response) => {
  response.json(cancelRemote(request, request.params.id))
})

function registerReviewRoutes(queue: Queue, permission: string) {
  const path = '/attendance/' + queue
  router.get(path, (request, response) => {
    response.json(getRequests(queue, getAuthenticatedUser(request).id))
  })
  router.get(path + '/review', (request, response) => {
    requirePermission(getAuthenticatedUser(request), permission)
    response.json(getRequests(queue))
  })
  router.patch<{ id: string }>(path + '/:id', (request, response) => {
    requirePermission(getAuthenticatedUser(request), permission)
    const { status } = decision.parse(request.body)
    decideRequest(request, queue, request.params.id, status)
    response.sendStatus(204)
  })
}

registerReviewRoutes('corrections', 'correction-approval')
registerReviewRoutes('remote', 'remote-attendance-approval')

export default router
