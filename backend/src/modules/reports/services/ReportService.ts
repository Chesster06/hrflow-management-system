import { ApiError, localDate } from '../../../shared/Access.js'
import { listReportDepartments, readReportRows, type ReportPage } from '../repositories/ReportRepository.js'

const reportColumns: Record<ReportPage, string[]> = {
  'employee-report': ['Employee ID', 'Employee', 'Department', 'Position', 'Join date', 'Status'],
  'attendance-report': ['Department', 'Employees with scans', 'Days with scans', 'Clock in', 'Clock out'],
  'leave-report': ['Leave type', 'Requests', 'Approved', 'Pending', 'Approved days'],
  'payroll-report': ['Department', 'Employees', 'Gross payroll (RM)', 'Deductions (RM)', 'Net payroll (RM)'],
  'overtime-report': ['Department', 'Requests', 'Approved', 'Pending', 'Rejected', 'Approved hours'],
  'reimbursement-report': ['Department', 'Claims', 'Approved', 'Pending', 'Rejected', 'Approved amount (RM)'],
}

export function getReport(page: ReportPage, filters: { from?: string; to?: string; departmentId: string }) {
  const { from = '', to = '9999-12-31', departmentId } = filters
  if (from > to) throw new ApiError(400, 'The start date must be on or before the end date.')
  const rows = readReportRows(page, { from, to, departmentId }, localDate())
  return { columns: reportColumns[page], rows: rows.map(row => row.map(String)),
    departments: listReportDepartments(), page, filters }
}
