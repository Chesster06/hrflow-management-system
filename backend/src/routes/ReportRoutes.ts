import { Router } from 'express'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { getAuthenticatedUser, ApiError, localDate, requirePermission } from '../services/Access.js'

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
  const applied = filters.parse(request.query)
  const { from = '', to = '9999-12-31', departmentId } = applied
  if (from > to) throw new ApiError(400, 'The start date must be on or before the end date.')
  const departments = database.prepare('SELECT id,name FROM departments ORDER BY name').all()
  const range = { from, to, departmentId }
  let rows: unknown[][]
  let columns: string[]
  switch (reportPage) {
    case 'employee-report':
      columns = ['Employee ID', 'Employee', 'Department', 'Position', 'Join date', 'Status']
      rows = database.prepare(`
        SELECT e.id,e.name,d.name,e.position,COALESCE(NULLIF(e.start_date,''),'—'),
          CASE WHEN e.disabled THEN 'Disabled' WHEN e.end_date<>'' AND e.end_date<@today THEN 'Expired'
          WHEN e.start_date>@today THEN 'Upcoming' ELSE 'Active' END
        FROM employees e JOIN departments d ON d.id=e.department_id
        WHERE (@departmentId='' OR d.id=@departmentId) AND e.start_date BETWEEN @from AND @to
        ORDER BY e.name,e.id
      `).raw().all({ ...range, today: localDate() }) as unknown[][]
      break
    case 'attendance-report':
      columns = ['Department', 'Employees with scans', 'Days with scans', 'Clock in', 'Clock out']
      rows = database.prepare(`
        SELECT d.name,count(DISTINCT e.id),count(DISTINCT a.work_date),
          sum(a.event_type='in'),sum(a.event_type='out')
        FROM attendance_events a JOIN employees e ON e.id=a.employee_id JOIN departments d ON d.id=e.department_id
        WHERE (@departmentId='' OR d.id=@departmentId) AND a.work_date BETWEEN @from AND @to
        GROUP BY d.id ORDER BY d.name
      `).raw().all(range) as unknown[][]
      break
    case 'leave-report':
      columns = ['Leave type', 'Requests', 'Approved', 'Pending', 'Approved days']
      rows = database.prepare(`
        SELECT CASE l.leave_type WHEN 'annual-leave' THEN 'Annual leave' WHEN 'sick-leave' THEN 'Sick leave'
          WHEN 'emergency-leave' THEN 'Emergency leave' ELSE 'Unpaid leave' END,
          count(*),sum(l.status='approved'),sum(l.status='pending'),
          sum(CASE WHEN l.status='approved' THEN CAST(julianday(min(l.end_date,@to)) -
            julianday(max(l.start_date,@from)) + 1 AS INTEGER) ELSE 0 END)
        FROM leave_requests l JOIN employees e ON e.id=l.employee_id
        WHERE (@departmentId='' OR e.department_id=@departmentId) AND l.start_date<=@to AND l.end_date>=@from
        GROUP BY l.leave_type ORDER BY l.leave_type
      `).raw().all(range) as unknown[][]
      break
    case 'payroll-report':
      columns = ['Department', 'Employees', 'Gross payroll (RM)', 'Deductions (RM)', 'Net payroll (RM)']
      rows = database.prepare(`
        SELECT d.name,count(DISTINCT p.employee_id),
          CASE WHEN min(p.gross_sen)=0 THEN 'Incomplete' ELSE printf('%.2f',sum(p.gross_sen)/100.0) END,
          CASE WHEN min(p.gross_sen)=0 THEN 'Incomplete' ELSE printf('%.2f',sum(p.deductions_sen)/100.0) END,
          CASE WHEN min(p.gross_sen)=0 THEN 'Incomplete' ELSE printf('%.2f',sum(p.gross_sen-p.deductions_sen)/100.0) END
        FROM payslips p JOIN departments d ON d.id=p.department_id
        WHERE (@departmentId='' OR d.id=@departmentId) AND p.period BETWEEN @from AND @to
        GROUP BY d.id ORDER BY d.name
      `).raw().all({ departmentId, from: from.slice(0, 7), to: to.slice(0, 7) }) as unknown[][]
      break
    case 'overtime-report':
      columns = ['Department', 'Requests', 'Approved', 'Pending', 'Rejected', 'Approved hours']
      rows = database.prepare(`
        SELECT d.name,count(*),sum(o.status='approved'),sum(o.status='pending'),sum(o.status='rejected'),
          printf('%.2f',sum(CASE WHEN o.status='approved' THEN o.minutes ELSE 0 END) / 60.0)
        FROM overtime_requests o JOIN employees e ON e.id=o.employee_id JOIN departments d ON d.id=e.department_id
        WHERE (@departmentId='' OR d.id=@departmentId) AND o.work_date BETWEEN @from AND @to
        GROUP BY d.id ORDER BY d.name
      `).raw().all(range) as unknown[][]
      break
    case 'reimbursement-report':
      columns = ['Department', 'Claims', 'Approved', 'Pending', 'Rejected', 'Approved amount (RM)']
      rows = database.prepare(`
        SELECT d.name,count(*),sum(r.status='approved'),sum(r.status='pending'),sum(r.status='rejected'),
          printf('%.2f',sum(CASE WHEN r.status='approved' THEN r.amount_sen ELSE 0 END) / 100.0)
        FROM reimbursement_claims r JOIN employees e ON e.id=r.employee_id JOIN departments d ON d.id=e.department_id
        WHERE (@departmentId='' OR d.id=@departmentId) AND r.expense_date BETWEEN @from AND @to
        GROUP BY d.id ORDER BY d.name
      `).raw().all(range) as unknown[][]
      break
  }
  response.json({ columns, rows: rows.map(row => row.map(String)), departments, page: reportPage, filters: applied })
})

export default router
