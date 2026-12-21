import { z } from 'zod'
import { database } from '../database/Database.js'
import { ApiError, type Actor } from './Access.js'
import { accessAllowed, grantablePages, hashPassword, managementPages, passwordSchema, readEmployee } from './Accounts.js'

const employeeId = z.string().trim().regex(/^[a-zA-Z0-9_-]{1,32}$/, 'Use up to 32 letters, digits, underscores or hyphens.')
const text = z.string().trim().min(1).max(120)
const personal = z.strictObject({
  phone: z.string().trim().max(40).regex(/^(?:\+?[\d(][\d(). -]*)?$/, 'Enter a valid phone number.'),
  nationality: z.string().trim().max(100),
})
const details = personal.extend({
  name: text,
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
  departmentId: text,
  position: text,
  employmentType: z.enum(['Permanent', 'Contract', 'Intern']),
  startDate: z.iso.date(),
  endDate: z.union([z.iso.date(), z.literal('')]),
  managerId: employeeId.nullable(),
  workLocation: z.string().trim().max(120),
  workSchedule: z.string().trim().max(120),
})
const newAccount = details.extend({
  id: employeeId,
  password: passwordSchema,
  phone: details.shape.phone.default(''),
  nationality: details.shape.nationality.default(''),
  endDate: details.shape.endDate.default(''),
  managerId: details.shape.managerId.default(null),
  workLocation: details.shape.workLocation.default(''),
  workSchedule: details.shape.workSchedule.default(''),
})
const changes = details.extend({ disabled: z.boolean() }).partial()
const permissionFields = z.strictObject({
  permissions: z.array(z.enum(grantablePages)).max(grantablePages.length),
})

function validateAssignment(employee: Pick<ReturnType<typeof readEmployee>,
  'id' | 'departmentId' | 'employmentType' | 'startDate' | 'endDate'> & { managerId: string | null }) {
  const { id, employmentType, startDate, endDate, departmentId, managerId } = employee
  if (employmentType === 'Permanent' && endDate) {
    throw new ApiError(400, 'Permanent employees cannot have an end date.')
  }
  if (employmentType !== 'Permanent' && (!startDate || !endDate || endDate < startDate)) {
    throw new ApiError(400, 'Enter a start date and an end date on or after it.')
  }
  if (!database.prepare('SELECT 1 FROM departments WHERE id = ?').get(departmentId)) {
    throw new ApiError(400, 'Select an existing department.')
  }
  if (!managerId) return
  const manager = database.prepare('SELECT manager_id FROM employees WHERE id = ?').pluck()
  const visited = new Set([id])
  let current: string | null = managerId
  while (current) {
    if (visited.has(current)) throw new ApiError(400, 'This reporting assignment creates a cycle.')
    visited.add(current)
    const next = manager.get(current) as string | null | undefined
    if (next === undefined) throw new ApiError(400, 'Select an existing manager.')
    current = next
  }
}

export function updateProfile(id: string, body: unknown) {
  const fields = personal.partial().parse(body)
  if (!Object.keys(fields).length) throw new ApiError(400, 'Enter profile details to update.')
  const current = readEmployee(id)
  database.prepare('UPDATE employees SET phone=?, nationality=?, updated_at=CURRENT_TIMESTAMP WHERE id=?')
    .run(fields.phone ?? current.phone, fields.nationality ?? current.nationality, id)
  return readEmployee(id)
}

export async function prepareEmployee(body: unknown) {
  const { password, ...employee } = newAccount.parse(body)
  return { ...employee, passwordHash: await hashPassword(password) }
}

// Creating an account, moving it or resetting its password must not confer extra access.
export function canManageMembers(actor: Actor, departmentId: string) {
  return actor.role === 'admin' || readDepartmentPermissions(departmentId).every(page => actor.permissions.includes(page))
}

function requireMemberAccess(actor: Actor, employee: ReturnType<typeof readEmployee>) {
  if (actor.role !== 'admin' && (employee.role === 'admin' || employee.id === actor.id ||
      !canManageMembers(actor, employee.departmentId))) {
    throw new ApiError(403, 'Only an administrator can manage this account.')
  }
}

function requireAssignmentAccess(actor: Actor, departmentId: string) {
  if (!canManageMembers(actor, departmentId)) {
    throw new ApiError(403, 'Only an administrator can assign employees to a department with additional access.')
  }
}

export function createEmployee(actor: Actor, employee: Awaited<ReturnType<typeof prepareEmployee>>) {
  requireAssignmentAccess(actor, employee.departmentId)
  validateAssignment(employee)
  if (database.prepare('SELECT 1 FROM employees WHERE id=? OR email=?').get(employee.id, employee.email)) {
    throw new ApiError(409, 'That employee ID or work email is already in use.')
  }
  database.prepare(`
    INSERT INTO employees (id, name, email, phone, nationality, password_hash, department_id, position,
      employment_type, start_date, end_date, manager_id, work_location, work_schedule, role)
    VALUES (@id, @name, @email, @phone, @nationality, @passwordHash, @departmentId, @position,
      @employmentType, @startDate, @endDate, @managerId, @workLocation, @workSchedule, 'employee')
  `).run(employee)
  return readEmployee(employee.id)
}

export function updateEmployee(actor: Actor, id: string, body: unknown) {
  const fields = changes.parse(body)
  if (!Object.keys(fields).length) throw new ApiError(400, 'Enter employee details to update.')
  const current = readEmployee(id)
  requireMemberAccess(actor, current)
  if (fields.departmentId) requireAssignmentAccess(actor, fields.departmentId)
  const employee = { ...current, ...fields }
  validateAssignment(employee)
  const allowed = accessAllowed({
    disabled: Number(employee.disabled), start_date: employee.startDate, end_date: employee.endDate,
  })
  if (current.role === 'admin' && (!allowed || employee.endDate)) {
    throw new ApiError(409, 'The administrator must retain permanent access.')
  }
  if (database.prepare('SELECT 1 FROM employees WHERE email=? AND id<>?').get(employee.email, id)) {
    throw new ApiError(409, 'That work email is already in use.')
  }
  database.prepare(`
    UPDATE employees SET name=@name, email=@email, phone=@phone, nationality=@nationality,
      department_id=@departmentId, position=@position, employment_type=@employmentType,
      start_date=@startDate, end_date=@endDate, manager_id=@managerId, work_location=@workLocation,
      work_schedule=@workSchedule, disabled=@disabled, updated_at=CURRENT_TIMESTAMP WHERE id=@id
  `).run({ ...employee, managerId: employee.managerId || null, disabled: Number(employee.disabled) })
  if (!allowed) revokeSessions(id)
  return readEmployee(id)
}

export function deleteEmployee(actor: Actor, id: string) {
  const employee = readEmployee(id)
  requireMemberAccess(actor, employee)
  if (employee.role === 'admin') {
    throw new ApiError(409, 'The administrator account cannot be deleted.')
  }

  // Remove dependent records first because the existing schema keeps employee
  // references for historical records as non-null foreign keys.
  database.prepare('UPDATE departments SET head_id=NULL WHERE head_id=?').run(id)
  database.prepare('UPDATE employees SET manager_id=NULL WHERE manager_id=?').run(id)
  database.prepare('DELETE FROM sessions WHERE employee_id=?').run(id)
  database.prepare('DELETE FROM audit_log WHERE employee_id=?').run(id)
  database.prepare('DELETE FROM attendance_corrections WHERE employee_id=? OR reviewer_id=?').run(id, id)
  database.prepare('DELETE FROM remote_attendance_requests WHERE employee_id=? OR reviewer_id=?').run(id, id)
  database.prepare('DELETE FROM leave_requests WHERE employee_id=? OR reviewer_id=?').run(id, id)
  database.prepare('DELETE FROM reimbursement_claims WHERE employee_id=? OR reviewer_id=?').run(id, id)
  database.prepare('DELETE FROM overtime_requests WHERE employee_id=? OR reviewer_id=?').run(id, id)
  database.prepare('DELETE FROM attendance_events WHERE employee_id=?').run(id)
  database.prepare('DELETE FROM payslips WHERE employee_id=? OR published_by=?').run(id, id)
  database.prepare('DELETE FROM announcements WHERE author_id=?').run(id)

  if (!database.prepare('DELETE FROM employees WHERE id=?').run(id).changes) {
    throw new ApiError(404, 'Employee not found.')
  }
}

function revokeSessions(id: string) {
  database.prepare('DELETE FROM sessions WHERE employee_id=?').run(id)
}

export function resetPassword(actor: Actor, id: string, passwordHash: string) {
  const employee = readEmployee(id)
  requireMemberAccess(actor, employee)
  if (employee.role === 'admin') {
    throw new ApiError(409, 'Use Settings to change your administrator password.')
  }
  database.prepare('UPDATE employees SET password_hash=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(passwordHash, id)
  revokeSessions(id)
}

export function readDepartmentPermissions(departmentId: string) {
  return database.prepare('SELECT page FROM department_permissions WHERE department_id=? ORDER BY page')
    .pluck().all(departmentId) as string[]
}

export function readDepartment(departmentId: string) {
  const department = database.prepare(`
    SELECT id, name, code, head_id AS headId, description
    FROM departments WHERE id=?
  `).get(departmentId) as {
    id: string; name: string; code: string; headId: string | null; description: string
  } | undefined
  if (!department) throw new ApiError(404, 'Department not found.')
  return { ...department, permissions: readDepartmentPermissions(departmentId) }
}

export function replaceDepartmentPermissions(actor: Actor, departmentId: string, body: unknown) {
  const { permissions } = permissionFields.parse(body)
  const current = readDepartment(departmentId)
  if (actor.role !== 'admin') {
    if (departmentId === actor.departmentId) throw new ApiError(403, 'Only an administrator can change your own department permissions.')
    if (managementPages.some(page => permissions.includes(page) !== current.permissions.includes(page))) {
      throw new ApiError(403, 'Only an administrator can change Management permissions.')
    }
  }
  if (new Set(permissions).size !== permissions.length) throw new ApiError(400, 'Select each page only once.')
  database.prepare('DELETE FROM department_permissions WHERE department_id=?').run(departmentId)
  const grant = database.prepare('INSERT INTO department_permissions(department_id, page) VALUES (?,?)')
  for (const page of permissions) grant.run(departmentId, page)
  database.prepare('UPDATE employees SET updated_at=CURRENT_TIMESTAMP WHERE department_id=?').run(departmentId)
  return readDepartment(departmentId)
}
