import { database } from '../../../database/Database.js'

export type PayslipFile = { period: string; content: Buffer }
export type CreatePayslipResult = 'employee-missing' | 'duplicate' | 'created'

export function createPayslip(record: {
  id: string; employeeId: string; month: string; gross: number; deductions: number; content: Buffer; publishedBy: string
}, afterCreated: () => void): CreatePayslipResult {
  return database.transaction((): CreatePayslipResult => {
    const departmentId = database.prepare('SELECT department_id FROM employees WHERE id=?').pluck().get(record.employeeId)
    if (!departmentId) return 'employee-missing'
    const inserted = database.prepare(`
      INSERT INTO payslips(id,employee_id,department_id,period,gross_sen,deductions_sen,content,published_by)
      VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(employee_id,period) DO NOTHING
    `).run(record.id, record.employeeId, departmentId, record.month, record.gross,
      record.deductions, record.content, record.publishedBy)
    if (!inserted.changes) return 'duplicate'
    afterCreated()
    return 'created'
  }).immediate()
}

export function listAssignableEmployees() {
  return database.prepare("SELECT id, name FROM employees WHERE role='employee' ORDER BY name COLLATE NOCASE, id").all()
}

export function listEmployeePayslips(employeeId: string) {
  return database.prepare(`
    SELECT p.id, p.period AS month, e.name AS employee, e.id AS employeeId,
      printf('%.2f',p.gross_sen/100.0) AS gross, printf('%.2f',p.deductions_sen/100.0) AS deductions,
      printf('%.2f',(p.gross_sen-p.deductions_sen)/100.0) AS net
    FROM payslips p JOIN employees e ON e.id=p.employee_id
    WHERE p.employee_id=? ORDER BY p.period DESC
  `).all(employeeId)
}

export function readEmployeePayslip(payslipId: string, employeeId: string): PayslipFile | undefined {
  return database.prepare('SELECT period,content FROM payslips WHERE id=? AND employee_id=?')
    .get(payslipId, employeeId) as PayslipFile | undefined
}
