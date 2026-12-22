import { database } from '../../../database/Database.js'

export type DepartmentPermissionsRecord = {
  id: string; name: string; code: string; headId: string | null; description: string
}
export type EmployeeWriteRecord = {
  id: string; name: string; email: string; phone: string; nationality: string; passwordHash?: string
  departmentId: string; position: string; employmentType: string; startDate: string; endDate: string
  managerId: string | null; workLocation: string; workSchedule: string; disabled?: number | boolean
}

export function departmentExists(departmentId: string): boolean {
  return Boolean(database.prepare('SELECT 1 FROM departments WHERE id=?').get(departmentId))
}

export function findManagerId(employeeId: string): string | null | undefined {
  return database.prepare('SELECT manager_id FROM employees WHERE id=?').pluck().get(employeeId) as string | null | undefined
}

export function updateEmployeeProfile(employeeId: string, phone: string, nationality: string) {
  database.prepare('UPDATE employees SET phone=?, nationality=?, updated_at=CURRENT_TIMESTAMP WHERE id=?')
    .run(phone, nationality, employeeId)
}

export function employeeIdOrEmailExists(employeeId: string, email: string): boolean {
  return Boolean(database.prepare('SELECT 1 FROM employees WHERE id=? OR email=?').get(employeeId, email))
}

export function insertEmployee(employee: EmployeeWriteRecord) {
  database.prepare(`
    INSERT INTO employees (id, name, email, phone, nationality, password_hash, department_id, position,
      employment_type, start_date, end_date, manager_id, work_location, work_schedule, role)
    VALUES (@id, @name, @email, @phone, @nationality, @passwordHash, @departmentId, @position,
      @employmentType, @startDate, @endDate, @managerId, @workLocation, @workSchedule, 'employee')
  `).run(employee)
}

export function employeeEmailInUse(email: string, exceptEmployeeId: string): boolean {
  return Boolean(database.prepare('SELECT 1 FROM employees WHERE email=? AND id<>?').get(email, exceptEmployeeId))
}

export function updateEmployeeRecord(employee: EmployeeWriteRecord & { disabled: number }) {
  database.prepare(`
    UPDATE employees SET name=@name, email=@email, phone=@phone, nationality=@nationality,
      department_id=@departmentId, position=@position, employment_type=@employmentType,
      start_date=@startDate, end_date=@endDate, manager_id=@managerId, work_location=@workLocation,
      work_schedule=@workSchedule, disabled=@disabled, updated_at=CURRENT_TIMESTAMP WHERE id=@id
  `).run(employee)
}

export function deleteEmployeeAndReferences(employeeId: string): boolean {
  database.prepare('UPDATE departments SET head_id=NULL WHERE head_id=?').run(employeeId)
  database.prepare('UPDATE employees SET manager_id=NULL WHERE manager_id=?').run(employeeId)
  database.prepare('DELETE FROM sessions WHERE employee_id=?').run(employeeId)
  database.prepare('DELETE FROM audit_log WHERE employee_id=?').run(employeeId)
  database.prepare('DELETE FROM attendance_corrections WHERE employee_id=? OR reviewer_id=?').run(employeeId, employeeId)
  database.prepare('DELETE FROM remote_attendance_requests WHERE employee_id=? OR reviewer_id=?').run(employeeId, employeeId)
  database.prepare('DELETE FROM leave_requests WHERE employee_id=? OR reviewer_id=?').run(employeeId, employeeId)
  database.prepare('DELETE FROM reimbursement_claims WHERE employee_id=? OR reviewer_id=?').run(employeeId, employeeId)
  database.prepare('DELETE FROM overtime_requests WHERE employee_id=? OR reviewer_id=?').run(employeeId, employeeId)
  database.prepare('DELETE FROM attendance_events WHERE employee_id=?').run(employeeId)
  database.prepare('DELETE FROM payslips WHERE employee_id=? OR published_by=?').run(employeeId, employeeId)
  database.prepare('DELETE FROM announcements WHERE author_id=?').run(employeeId)
  return Boolean(database.prepare('DELETE FROM employees WHERE id=?').run(employeeId).changes)
}

export function deleteEmployeeSessions(employeeId: string) {
  database.prepare('DELETE FROM sessions WHERE employee_id=?').run(employeeId)
}

export function updateEmployeePassword(employeeId: string, passwordHash: string) {
  database.prepare('UPDATE employees SET password_hash=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(passwordHash, employeeId)
}

export function listDepartmentPermissions(departmentId: string): string[] {
  return database.prepare('SELECT page FROM department_permissions WHERE department_id=? ORDER BY page')
    .pluck().all(departmentId) as string[]
}

export function findDepartmentRecord(departmentId: string): DepartmentPermissionsRecord | undefined {
  return database.prepare(`SELECT id, name, code, head_id AS headId, description
    FROM departments WHERE id=?`).get(departmentId) as DepartmentPermissionsRecord | undefined
}

export function replaceDepartmentPermissionRecords(departmentId: string, permissions: string[]) {
  database.prepare('DELETE FROM department_permissions WHERE department_id=?').run(departmentId)
  const grantPermission = database.prepare('INSERT INTO department_permissions(department_id, page) VALUES (?,?)')
  for (const page of permissions) grantPermission.run(departmentId, page)
  database.prepare('UPDATE employees SET updated_at=CURRENT_TIMESTAMP WHERE department_id=?').run(departmentId)
}
