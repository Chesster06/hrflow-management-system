import { database } from '../../../database/Database.js'

export type DepartmentRecord = {
  id: string; name: string; code: string; headId: string | null; description: string
}
export type EmployeeDirectoryFilter = {
  search: string; departmentId: string; status: 'all' | 'active' | 'pending' | 'revoked'
}

export function inManagementTransaction<T>(operation: () => T): T {
  return database.transaction(operation).immediate()
}

export function listEmployeesForPermissionOptions() {
  return database.prepare("SELECT id, name, department_id AS departmentId FROM employees WHERE role='employee' ORDER BY name COLLATE NOCASE, id").all()
}

export function listEmployeeOptions() {
  return database.prepare('SELECT id, name FROM employees ORDER BY name COLLATE NOCASE, id').all()
}

export function listDepartmentOptions() {
  return database.prepare('SELECT id, name, code FROM departments ORDER BY name COLLATE NOCASE').all() as { id: string; name: string; code: string }[]
}

export function findEmployeeIds(filter: EmployeeDirectoryFilter): string[] {
  const conditions = ['1=1']
  const parameters: Record<string, string> = {}
  if (filter.search) {
    conditions.push("lower(name || ' ' || id || ' ' || email || ' ' || position) LIKE lower(@search)")
    parameters.search = `%${filter.search}%`
  }
  if (filter.departmentId) {
    conditions.push('department_id=@departmentId')
    parameters.departmentId = filter.departmentId
  }
  if (filter.status === 'active') conditions.push("disabled=0 AND (start_date='' OR start_date<=date('now')) AND (end_date='' OR end_date>=date('now'))")
  if (filter.status === 'pending') conditions.push("start_date>date('now')")
  if (filter.status === 'revoked') conditions.push("disabled=1 OR (end_date<>'' AND end_date<date('now'))")
  return database.prepare(`SELECT id FROM employees WHERE ${conditions.join(' AND ')} ORDER BY name COLLATE NOCASE, id`)
    .pluck().all(parameters) as string[]
}

export function employeeExists(employeeId: string): boolean {
  return Boolean(database.prepare('SELECT 1 FROM employees WHERE id=?').get(employeeId))
}

export function departmentNameOrCodeExists(name: string, code: string, exceptId: string): boolean {
  return Boolean(database.prepare('SELECT 1 FROM departments WHERE (name=? OR code=?) AND id<>?').get(name, code, exceptId))
}

export function saveDepartmentRecord(department: DepartmentRecord, create: boolean) {
  database.prepare(create
    ? 'INSERT INTO departments(id,name,code,head_id,description) VALUES (@id,@name,@code,@headId,@description)'
    : 'UPDATE departments SET name=@name,code=@code,head_id=@headId,description=@description WHERE id=@id'
  ).run(department)
}

export function listDepartments(): DepartmentRecord[] {
  return database.prepare('SELECT id, name, code, head_id AS headId, description FROM departments ORDER BY name COLLATE NOCASE').all() as DepartmentRecord[]
}

export function findDepartment(departmentId: string): DepartmentRecord | undefined {
  return database.prepare('SELECT id, name, code, head_id AS headId, description FROM departments WHERE id=?')
    .get(departmentId) as DepartmentRecord | undefined
}

export function departmentHasEmployees(departmentId: string): boolean {
  return Boolean(database.prepare('SELECT 1 FROM employees WHERE department_id=?').get(departmentId))
}

export function deleteDepartment(departmentId: string): boolean {
  return Boolean(database.prepare('DELETE FROM departments WHERE id=?').run(departmentId).changes)
}

export function listAuditEntries(filter: { search: string; module: string; before: number | null; count: number }) {
  return database.prepare(`
    SELECT a.id, a.created_at AS createdAt, a.employee_id AS employeeId, e.name AS employeeName,
      a.action, a.module, a.target_id AS targetId, a.ip
    FROM audit_log a JOIN employees e ON a.employee_id=e.id
    WHERE (@before IS NULL OR a.id < @before) AND (@module='' OR a.module=@module)
      AND (@search='' OR instr(lower(e.name || ' ' || e.id || ' ' || a.action || ' ' || a.target_id), lower(@search)) > 0)
    ORDER BY a.id DESC LIMIT @count
  `).all(filter) as { id: number }[]
}

export function listAuditModules() {
  return database.prepare('SELECT DISTINCT module FROM audit_log ORDER BY module').pluck().all()
}
