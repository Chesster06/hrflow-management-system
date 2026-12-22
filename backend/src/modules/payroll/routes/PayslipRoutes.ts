import { Router } from 'express'
import { z } from 'zod'
import { getAuthenticatedUser, audit, requirePermission } from '../../../shared/Access.js'
import { assignPayslip, getAssignableEmployees, getPayslipFile, getPayslipHistory } from '../services/PayslipService.js'

const router = Router()
const maxPayslipBytes = 5 * 1024 * 1024
const maxPayslipBase64Length = Math.ceil(maxPayslipBytes / 3) * 4
const money = z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/, 'Use ringgit with up to two decimal places.')
  .transform(value => {
    const [ringgit, sen = ''] = value.split('.')
    return Number(ringgit) * 100 + Number(sen.padEnd(2, '0'))
  })
const assignment = z.strictObject({
  employeeId: z.string().min(1).max(64),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  content: z.string().min(1).max(maxPayslipBase64Length, 'Payslip PDF must be 5 MB or smaller.'),
  gross: money,
  deductions: money,
})

router.post('/payslips/assign', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'assign-payslip')
  const payslipId = assignPayslip({ ...assignment.parse(request.body), publishedBy: currentUser.id },
    createdId => audit(request, 'Assigned payslip', 'Payroll', createdId))
  response.status(201).json({ id: payslipId })
})

router.get('/payslips/assign/employees', (request, response) => {
  requirePermission(getAuthenticatedUser(request), 'assign-payslip')
  response.json(getAssignableEmployees())
})

router.get('/payslips', (request, response) => {
  response.json(getPayslipHistory(getAuthenticatedUser(request).id))
})

router.get('/payslips/:id/file', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const file = getPayslipFile(request.params.id, currentUser.id)
  audit(request, 'Downloaded payslip', 'Payroll', request.params.id)
  response.attachment('payslip-' + file.period + '.pdf').type('application/pdf').send(file.content)
})

export default router
