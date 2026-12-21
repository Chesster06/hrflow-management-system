import { randomUUID } from 'node:crypto'
import { Router, type Request } from 'express'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { getAuthenticatedUser, ApiError, audit, hasPermission, requirePermission } from '../services/Access.js'
import { grantablePages, hashPassword, passwordSchema, readEmployee, standardPages } from '../services/Accounts.js'
import {
  canManageMembers, createEmployee, deleteEmployee, prepareEmployee, readDepartmentPermissions,
  replaceDepartmentPermissions, resetPassword, updateEmployee, updateProfile,
} from '../services/ManagementEmployees.js'

const router = Router()

function change<T>(request: Request, action: string, targetId: string, write: () => T, module = 'Management') {
  return database.transaction(() => {
    const updatedValue = write()
    audit(request, action, module, targetId)
    return updatedValue
  }).immediate()
}

router.get('/profile', (request, response) => {
  response.json(readEmployee(getAuthenticatedUser(request).id))
})

router.patch('/profile', (request, response) => {
  const employeeId = getAuthenticatedUser(request).id
  response.json(change(request, 'Updated personal details', employeeId, () => updateProfile(employeeId, request.body), 'Profile'))
})

// A form can list names for its selectors without opening the full employee directory.
const directoryPage = z.enum(['all-employees', 'add-employee', 'all-departments', 'create-department', 'manage-permissions'])
router.get('/management/options/:page', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const managementPage = directoryPage.parse(request.params.page)
  requirePermission(currentUser, managementPage)
  const people = managementPage === 'all-employees' ? [] : managementPage === 'manage-permissions'
    ? database.prepare("SELECT id, name, department_id AS departmentId FROM employees WHERE role='employee' ORDER BY name COLLATE NOCASE, id").all()
    : database.prepare('SELECT id, name FROM employees ORDER BY name COLLATE NOCASE, id').all()
  const departments = managementPage === 'create-department' || managementPage === 'all-departments' ? [] :
    database.prepare('SELECT id, name, code FROM departments ORDER BY name COLLATE NOCASE').all() as { id: string }[]
  response.json({
    people,
    departments: departments.map(department => managementPage === 'manage-permissions'
      ? { ...department, permissions: readDepartmentPermissions(department.id) }
      : { ...department, canManageMembers: canManageMembers(currentUser, department.id) }),
  })
})

const employeeDirectoryQuery = z.strictObject({
  search: z.string().trim().max(160).default(''),
  departmentId: z.string().trim().max(32).default(''),
  status: z.enum(['all', 'active', 'pending', 'revoked']).default('all'),
})

router.get('/employees', (request, response) => {
  requirePermission(getAuthenticatedUser(request), 'all-employees')
  const query = employeeDirectoryQuery.parse(request.query)
  const filters = ['1=1']
  const queryParameters: Record<string, string> = {}
  if (query.search) {
    filters.push("lower(name || ' ' || id || ' ' || email || ' ' || position) LIKE lower(@search)")
    queryParameters.search = `%${query.search}%`
  }
  if (query.departmentId) {
    filters.push('department_id=@departmentId')
    queryParameters.departmentId = query.departmentId
  }
  if (query.status === 'active') filters.push("disabled=0 AND (start_date='' OR start_date<=date('now')) AND (end_date='' OR end_date>=date('now'))")
  if (query.status === 'pending') filters.push("start_date>date('now')")
  if (query.status === 'revoked') filters.push("disabled=1 OR (end_date<>'' AND end_date<date('now'))")
  const employeeIds = database.prepare(`SELECT id FROM employees WHERE ${filters.join(' AND ')} ORDER BY name COLLATE NOCASE, id`)
    .pluck().all(queryParameters) as string[]
  response.json(employeeIds.map(readEmployee))
})

router.post('/employees', async (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'add-employee')
  const employee = await prepareEmployee(request.body)
  response.status(201).json(change(request, 'Created employee', employee.id, () => createEmployee(currentUser, employee)))
})

router.patch('/employees/:id', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'all-employees')
  const { id } = request.params
  const action = request.body?.disabled === true ? 'Disabled employee'
    : request.body?.disabled === false ? 'Enabled employee' : 'Updated employee'
  response.json(change(request, action, id, () => updateEmployee(currentUser, id, request.body)))
})

router.delete('/employees/:id', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'all-employees')
  const { id } = request.params
  change(request, 'Deleted employee', id, () => deleteEmployee(currentUser, id))
  response.sendStatus(204)
})

router.post('/employees/:id/reset-password', async (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'all-employees')
  const { id } = request.params
  const { password } = z.strictObject({ password: passwordSchema }).parse(request.body)
  const passwordHash = await hashPassword(password)
  change(request, 'Reset employee password', id, () => resetPassword(currentUser, id, passwordHash))
  response.sendStatus(204)
})

router.get('/permissions', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'manage-permissions')
  response.json(currentUser.role === 'admin' ? grantablePages : standardPages)
})

router.put('/departments/:id/permissions', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'manage-permissions')
  const { id } = request.params
  response.json(change(request, 'Replaced department permissions', id, () => replaceDepartmentPermissions(currentUser, id, request.body)))
})

const departmentFields = z.strictObject({
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{1,12}$/, 'Use up to 12 letters, digits, underscores or hyphens.'),
  headId: z.string().trim().min(1).max(32).nullable(),
  description: z.string().trim().max(1000),
})
type Department = z.infer<typeof departmentFields> & { id: string }
const departmentSelect = 'SELECT id, name, code, head_id AS headId, description FROM departments'

function saveDepartment(department: Department, create: boolean) {
  const { id: departmentId, headId, name, code } = department
  if (headId && !database.prepare('SELECT 1 FROM employees WHERE id=?').get(headId)) {
    throw new ApiError(400, 'Select an existing employee as department head.')
  }
  if (database.prepare('SELECT 1 FROM departments WHERE (name=? OR code=?) AND id<>?').get(name, code, departmentId)) {
    throw new ApiError(409, 'That department name or code is already in use.')
  }
  database.prepare(create
    ? 'INSERT INTO departments(id,name,code,head_id,description) VALUES (@id,@name,@code,@headId,@description)'
    : 'UPDATE departments SET name=@name,code=@code,head_id=@headId,description=@description WHERE id=@id'
  ).run(department)
  return department
}

router.get('/departments', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'all-departments')
  const departments = database.prepare(departmentSelect + ' ORDER BY name COLLATE NOCASE').all() as Department[]
  response.json(departments.map(department => ({
    ...department,
    permissions: hasPermission(currentUser, 'manage-permissions') ? readDepartmentPermissions(department.id) : undefined,
  })))
})

router.post('/departments', (request, response) => {
  requirePermission(getAuthenticatedUser(request), 'create-department')
  const departmentId = randomUUID()
  const department = departmentFields.extend({
    headId: departmentFields.shape.headId.default(null),
    description: departmentFields.shape.description.default(''),
  }).parse(request.body)
  response.status(201).json(change(request, 'Created department', departmentId, () => saveDepartment({ id: departmentId, ...department }, true)))
})

router.patch('/departments/:id', (request, response) => {
  requirePermission(getAuthenticatedUser(request), 'all-departments')
  const { id } = request.params
  const fields = departmentFields.partial().parse(request.body)
  if (!Object.keys(fields).length) throw new ApiError(400, 'Enter department details to update.')
  response.json(change(request, 'Updated department', id, () => {
    const existingDepartment = database.prepare(departmentSelect + ' WHERE id=?').get(id) as Department | undefined
    if (!existingDepartment) throw new ApiError(404, 'Department not found.')
    return saveDepartment({ ...existingDepartment, ...fields }, false)
  }))
})

router.delete('/departments/:id', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  requirePermission(currentUser, 'all-departments')
  const { id } = request.params
  change(request, 'Deleted department', id, () => {
    if (currentUser.role !== 'admin' && readDepartmentPermissions(id).length) {
      throw new ApiError(403, 'Ask an administrator to remove the permissions before deleting this department.')
    }
    if (database.prepare('SELECT 1 FROM employees WHERE department_id=?').get(id)) {
      throw new ApiError(409, 'Move all employees to another department before deleting this one.')
    }
    if (!database.prepare('DELETE FROM departments WHERE id=?').run(id).changes) {
      throw new ApiError(404, 'Department not found.')
    }
  })
  response.sendStatus(204)
})

const auditQuery = z.strictObject({
  search: z.string().trim().max(160).default(''),
  module: z.string().trim().max(120).default(''),
  before: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
})

router.get('/audit-log', (request, response) => {
  requirePermission(getAuthenticatedUser(request), 'audit-trail')
  const { search, module, before, limit } = auditQuery.parse(request.query)
  const entries = database.prepare(`
    SELECT a.id, a.created_at AS createdAt, a.employee_id AS employeeId, e.name AS employeeName,
      a.action, a.module, a.target_id AS targetId, a.ip
    FROM audit_log a JOIN employees e ON a.employee_id=e.id
    WHERE (@before IS NULL OR a.id < @before) AND (@module='' OR a.module=@module)
      AND (@search='' OR instr(lower(e.name || ' ' || e.id || ' ' || a.action || ' ' || a.target_id), lower(@search)) > 0)
    ORDER BY a.id DESC LIMIT @count
  `).all({ search, module, before: before ?? null, count: limit + 1 }) as { id: number }[]
  const modules = database.prepare('SELECT DISTINCT module FROM audit_log ORDER BY module').pluck().all()
  const nextBefore = entries.length > limit ? entries[limit - 1].id : null
  response.json({ entries: entries.slice(0, limit), modules, nextBefore })
})

export default router
