import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { getAuthenticatedUser, ApiError, audit, requirePermission } from '../services/Access.js'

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
  const { employeeId, month, content, gross, deductions } = assignment.parse(request.body)
  if (!gross) throw new ApiError(400, 'Gross pay must be greater than zero.')
  if (deductions > gross) throw new ApiError(400, 'Deductions cannot exceed gross pay.')
  const pdf = Buffer.from(content, 'base64')
  if (pdf.length > maxPayslipBytes || pdf.toString('base64') !== content ||
      !pdf.subarray(0, 5).equals(Buffer.from('%PDF-')) || !pdf.subarray(-1024).includes('%%EOF')) {
    throw new ApiError(400, 'Choose a valid PDF no larger than 5 MB.')
  }
  const payslipId = randomUUID()
  database.transaction(() => {
    const department = database.prepare('SELECT department_id FROM employees WHERE id=?').pluck().get(employeeId)
    if (!department) throw new ApiError(404, 'Employee not found.')
    const inserted = database.prepare(`
      INSERT INTO payslips(id,employee_id,department_id,period,gross_sen,deductions_sen,content,published_by)
      VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(employee_id,period) DO NOTHING
    `).run(payslipId, employeeId, department, month, gross, deductions, pdf, currentUser.id)
    if (!inserted.changes) throw new ApiError(409, 'A payslip already exists for this employee and month.')
    audit(request, 'Assigned payslip', 'Payroll', payslipId)
  }).immediate()
  response.status(201).json({ id: payslipId })
})

router.get('/payslips/assign/employees', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'assign-payslip')
  const employees = database.prepare("SELECT id, name FROM employees WHERE role='employee' ORDER BY name COLLATE NOCASE, id").all()
  response.json(employees)
})

router.get('/payslips', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const slips = database.prepare(`
    SELECT p.id, p.period AS month, e.name AS employee, e.id AS employeeId,
      printf('%.2f',p.gross_sen/100.0) AS gross, printf('%.2f',p.deductions_sen/100.0) AS deductions,
      printf('%.2f',(p.gross_sen-p.deductions_sen)/100.0) AS net
    FROM payslips p JOIN employees e ON e.id=p.employee_id
    WHERE p.employee_id=? ORDER BY p.period DESC
  `).all(currentUser.id)
  response.json(slips)
})

router.get('/payslips/:id/file', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const file = database.prepare('SELECT period,content FROM payslips WHERE id=? AND employee_id=?')
    .get(request.params.id, currentUser.id) as { period: string; content: Buffer } | undefined
  if (!file) throw new ApiError(404, 'Payslip not found.')
  audit(request, 'Downloaded payslip', 'Payroll', request.params.id)
  response.attachment('payslip-' + file.period + '.pdf').type('application/pdf').send(file.content)
})

export default router
