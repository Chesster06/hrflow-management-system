import { randomUUID } from 'node:crypto'
import { ApiError } from '../../../shared/Access.js'
import {
  createPayslip, listAssignableEmployees, listEmployeePayslips, readEmployeePayslip,
} from '../repositories/PayslipRepository.js'

const maxPayslipBytes = 5 * 1024 * 1024

export function assignPayslip(record: {
  employeeId: string; month: string; content: string; gross: number; deductions: number; publishedBy: string
}, afterCreated: (id: string) => void): string {
  if (!record.gross) throw new ApiError(400, 'Gross pay must be greater than zero.')
  if (record.deductions > record.gross) throw new ApiError(400, 'Deductions cannot exceed gross pay.')
  const pdf = Buffer.from(record.content, 'base64')
  if (pdf.length > maxPayslipBytes || pdf.toString('base64') !== record.content ||
      !pdf.subarray(0, 5).equals(Buffer.from('%PDF-')) || !pdf.subarray(-1024).includes('%%EOF')) {
    throw new ApiError(400, 'Choose a valid PDF no larger than 5 MB.')
  }
  const payslipId = randomUUID()
  const result = createPayslip({ ...record, id: payslipId, content: pdf }, () => afterCreated(payslipId))
  if (result === 'employee-missing') throw new ApiError(404, 'Employee not found.')
  if (result === 'duplicate') throw new ApiError(409, 'A payslip already exists for this employee and month.')
  return payslipId
}

export function getAssignableEmployees() {
  return listAssignableEmployees()
}

export function getPayslipHistory(employeeId: string) {
  return listEmployeePayslips(employeeId)
}

export function getPayslipFile(payslipId: string, employeeId: string) {
  const file = readEmployeePayslip(payslipId, employeeId)
  if (!file) throw new ApiError(404, 'Payslip not found.')
  return file
}
