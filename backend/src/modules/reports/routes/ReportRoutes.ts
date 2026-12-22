import { Router } from 'express'
import { z } from 'zod'
import { getAuthenticatedUser, requirePermission } from '../../../shared/Access.js'
import { getReport } from '../services/ReportService.js'

const router = Router()
const reportType = z.enum([
  'employee-report', 'attendance-report', 'leave-report', 'payroll-report',
  'overtime-report', 'reimbursement-report',
])
const filters = z.strictObject({
  from: z.iso.date().optional(), to: z.iso.date().optional(), departmentId: z.string().max(64).default(''),
})

router.get('/reports/:page', (request, response) => {
  const reportPage = reportType.parse(request.params.page)
  requirePermission(getAuthenticatedUser(request), reportPage)
  response.json(getReport(reportPage, filters.parse(request.query)))
})

export default router
