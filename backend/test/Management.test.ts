import assert from 'node:assert/strict'
import { test } from 'node:test'
import { testAccounts } from './TestApp.js'

const { admin, employee, other, client, database } = await testAccounts()
const api = '/api/v1'
const newEmployee = {
  id: 'EMP-004', name: 'Test Employee', email: 'Test.Employee@example.com', phone: '+60 12 111 2222',
  password: 'test employee password', departmentId: 'D1', position: 'Developer', employmentType: 'Permanent',
  startDate: '2025-03-01', endDate: '', managerId: 'EMP1', workLocation: 'Office', workSchedule: 'Day',
}

test('only administrators can read or change management records, even with grants', async () => {
  await client().get(api + '/employees').expect(401)
  await admin.put(api + '/departments/D1/permissions').send({ permissions: ['employee-report'] }).expect(200)
  for (const resource of ['/employees', '/departments', '/permissions', '/audit-log']) {
    await employee.get(api + resource).expect(403)
  }
  await employee.post(api + '/employees').send(newEmployee).expect(403)
  await employee.patch(api + '/employees/EMP2').send({ disabled: true }).expect(403)
  await employee.post(api + '/employees/ADMIN/reset-password').send({ password: newEmployee.password }).expect(403)
  await employee.put(api + '/departments/D1/permissions').send({ permissions: ['payroll-report'] }).expect(403)
  await employee.post(api + '/departments').send({ name: 'Private', code: 'PR' }).expect(403)
  await employee.patch(api + '/departments/D1').send({ name: 'Private' }).expect(403)
  await employee.delete(api + '/departments/D1').expect(403)
  await admin.put(api + '/departments/D1/permissions').send({ permissions: [] }).expect(200)
})

test('the personal profile uses the session ID and rejects protected fields atomically', async () => {
  const otherBefore = (await other.get(api + '/profile').expect(200)).body
  const saved = await employee.patch(api + '/profile').send({ phone: ' +60 11 222 3333 ', nationality: 'Malaysian' }).expect(200)
  assert.equal(saved.body.id, 'EMP1')
  assert.equal(saved.body.phone, '+60 11 222 3333')
  assert.equal(saved.body.nationality, 'Malaysian')
  assert.doesNotMatch(saved.text, /password|sessionId/i)
  for (const forbidden of [{ id: 'EMP2' }, { role: 'admin' }, { permissions: ['payroll-report'] },
    { departmentId: 'D1' }, { email: 'new@example.com' }, { endDate: '' }, { disabled: false }]) {
    await employee.patch(api + '/profile').send({ phone: '999999', ...forbidden }).expect(400)
  }
  assert.deepEqual((await employee.get(api + '/profile')).body, saved.body)
  assert.deepEqual((await other.get(api + '/profile')).body, otherBefore)
})

test('provisioning, editing and listing use the same stored employee without exposing credentials', async () => {
  const created = await admin.post(api + '/employees').send(newEmployee).expect(201)
  assert.equal(created.body.role, 'employee')
  assert.equal(created.body.email, 'test.employee@example.com')
  assert.equal(created.body.departmentId, 'D1')
  assert.equal(created.body.managerName, 'EMP1 User')
  assert.equal(created.body.workSchedule, 'Day')
  assert.doesNotMatch(created.text, /password|sessionId/i)
  const path = api + '/employees/' + newEmployee.id
  const edited = await admin.patch(path).send({ position: 'Engineer', managerId: null }).expect(200)
  assert.equal(edited.body.position, 'Engineer')
  assert.ok(!edited.body.managerId)
  assert.equal(edited.body.phone, newEmployee.phone)
  const directory = await admin.get(api + '/employees').expect(200)
  assert.deepEqual(directory.body.find((item: { id: string }) => item.id === newEmployee.id), edited.body)
  assert.doesNotMatch(directory.text, /password|sessionId/i)
  await admin.post(api + '/employees').send({ ...newEmployee, email: 'different@example.com' }).expect(409)
  await admin.post(api + '/employees').send({ ...newEmployee, id: 'EMP-005', email: 'TEST.employee@example.com' }).expect(409)
  await admin.patch(path).send({ email: 'EMP1@example.com' }).expect(409)
  await admin.patch(path).send({ managerId: newEmployee.id }).expect(400)
  await admin.patch(path).send({ departmentId: 'missing' }).expect(400)
  await admin.patch(path).send({ role: 'admin' }).expect(400)
  await admin.patch(path).send({ employmentType: 'Intern' }).expect(400)
  await admin.patch(path).send({ employmentType: 'Contract', endDate: '2025-02-28' }).expect(400)
  await admin.patch(path).send({ startDate: '2025-02-29' }).expect(400)
  await admin.patch(path).send({ endDate: '2030-01-01' }).expect(400)
  await admin.patch(api + '/employees/MISSING').send({ disabled: true }).expect(404)
})

test('deleting an employee removes the account, related sessions and directory entry', async () => {
  const account = { ...newEmployee, id: 'DELETE-ME', email: 'delete-me@example.com' }
  const path = api + '/employees/' + account.id
  await admin.post(api + '/employees').send(account).expect(201)
  const employeeSession = client()
  await employeeSession.post(api + '/auth/login').send({ employeeId: account.id, password: account.password }).expect(200)

  await admin.delete(path).expect(204)
  assert.equal(database.prepare('SELECT id FROM employees WHERE id=?').get(account.id), undefined)
  assert.equal(database.prepare('SELECT id FROM sessions WHERE employee_id=?').get(account.id), undefined)
  await employeeSession.get(api + '/profile').expect(401)
  assert.ok(!(await admin.get(api + '/employees').expect(200)).body.some((item: { id: string }) => item.id === account.id))
  await admin.delete(api + '/employees/ADMIN').expect(409)
})

test('invalid credentials, dates and authority on creation leave no account behind', async () => {
  for (const invalid of [{ role: 'admin' }, { password: 'abc' }, { email: 'bad' }, { employmentType: 'Intern' },
    { id: '../EMP' }, { startDate: '2025-04-31' }, { managerId: 'missing' }]) {
    await admin.post(api + '/employees').send({ ...newEmployee, id: 'INVALID', email: 'invalid@example.com', ...invalid }).expect(400)
  }
  assert.equal(database.prepare("SELECT id FROM employees WHERE id = 'INVALID'").get(), undefined)
})

test('the owner cannot be disabled, given expiring access or reset through employee recovery', async () => {
  const path = api + '/employees/ADMIN'
  await admin.patch(path).send({ disabled: true }).expect(409)
  await admin.patch(path).send({ startDate: '2999-01-01' }).expect(409)
  await admin.patch(path).send({ employmentType: 'Contract', startDate: '2020-01-01', endDate: '2028-01-01' }).expect(409)
  await admin.patch(path).send({ role: 'employee' }).expect(400)
  await admin.post(path + '/reset-password').send({ password: newEmployee.password }).expect(409)
  await admin.get(api + '/employees').expect(200)
})

test('manager changes cannot create a reporting cycle', async () => {
  await admin.patch(api + '/employees/EMP1').send({ managerId: 'EMP2' }).expect(200)
  await admin.patch(api + '/employees/EMP2').send({ managerId: 'EMP1' }).expect(400)
  await admin.patch(api + '/employees/EMP1').send({ managerId: null }).expect(200)
})

test('a failed audit insert rolls back access changes and session revocation', async () => {
  database.exec(`CREATE TEMP TRIGGER reject_audit BEFORE INSERT ON audit_log
    BEGIN SELECT RAISE(ABORT, 'audit unavailable'); END`)
  try {
    await admin.patch(api + '/employees/EMP1').send({ disabled: true }).expect(409)
  } finally {
    database.exec('DROP TRIGGER reject_audit')
  }
  assert.equal((await employee.get(api + '/profile').expect(200)).body.disabled, false)
})

test('password recovery and disabling revoke sessions and keep employee records', async () => {
  const account = { ...newEmployee, id: 'RECOVER', email: 'recover@example.com' }
  const path = api + '/employees/RECOVER'
  await admin.post(api + '/employees').send(account).expect(201)
  const first = client()
  const second = client()
  const original = { employeeId: account.id, password: account.password }
  await first.post(api + '/auth/login').send(original).expect(200)
  await second.post(api + '/auth/login').send(original).expect(200)
  await admin.post(path + '/reset-password').send({ password: 'short' }).expect(400)
  await first.get(api + '/profile').expect(200)
  const password = 'new test password'
  await admin.post(path + '/reset-password').send({ password }).expect(204)
  await first.get(api + '/profile').expect(401)
  await second.get(api + '/profile').expect(401)
  await first.post(api + '/auth/login').send(original).expect(401)
  await first.post(api + '/auth/login').send({ employeeId: account.id, password }).expect(200)
  assert.equal((await admin.patch(path).send({ disabled: true }).expect(200)).body.disabled, true)
  await first.get(api + '/profile').expect(401)
  assert.equal(database.prepare("SELECT id FROM sessions WHERE employee_id='RECOVER'").get(), undefined)
  assert.equal((await admin.patch(path).send({ disabled: false }).expect(200)).body.name, account.name)
  await first.get(api + '/profile').expect(401)
  await first.post(api + '/auth/login').send({ employeeId: account.id, password }).expect(200)
  await admin.patch(path).send({ employmentType: 'Intern', endDate: '2025-10-01' }).expect(200)
  await first.get(api + '/profile').expect(401)
})

test('department grants are replaced atomically and limited to visible sidebar pages', async () => {
  const path = api + '/departments/D2/permissions'
  const pages: string[] = (await admin.get(api + '/permissions').expect(200)).body
  assert.ok(pages.includes('attendance-record') && pages.includes('leave-approval') && pages.includes('payslip') && pages.includes('payroll-report'))
  assert.ok(pages.includes('my-attendance') && pages.includes('annual-leave') && pages.includes('payslip'))
  await admin.put(path).send({ permissions: ['leave-approval'] }).expect(200)
  for (const page of ['audit-trail', 'add-employee', 'manage-permissions', 'settings', 'unknown']) {
    await admin.put(path).send({ permissions: ['payroll-report', page] }).expect(400)
  }
  assert.deepEqual((await other.get(api + '/profile')).body.permissions, ['leave-approval'])
  assert.deepEqual((await employee.get(api + '/profile')).body.permissions, [])
  await admin.put(path).send({ permissions: [] }).expect(200)
  assert.deepEqual((await other.get(api + '/profile')).body.permissions, [])
})

test('departments have generated IDs, valid heads, unique codes and names, and protected membership', async () => {
  const path = api + '/departments'
  const department = { name: 'Customer support', code: ' cs ', headId: 'EMP1', description: 'Customer service' }
  const created = (await admin.post(path).send(department).expect(201)).body
  assert.ok(created.id)
  assert.equal(created.code, 'CS')
  assert.equal(created.headId, 'EMP1')
  await admin.post(path).send({ ...department, name: 'Other', code: 'CS' }).expect(409)
  await admin.post(path).send({ ...department, name: 'customer support', code: 'AB' }).expect(409)
  await admin.patch(path + '/' + created.id).send({ headId: 'missing' }).expect(400)
  const edited = (await admin.patch(path + '/' + created.id).send({ name: 'Support', headId: null }).expect(200)).body
  assert.equal(edited.description, department.description)
  assert.equal(edited.name, 'Support')
  assert.equal(edited.headId, null)
  assert.ok((await admin.get(path)).body.some((item: { id: string }) => item.id === created.id))
  await admin.delete(path + '/D1').expect(409)
  await admin.delete(path + '/' + created.id).expect(204)
  await admin.delete(path + '/' + created.id).expect(404)
})

test('audit history records the actor and target without passwords and supports literal filters and pagination', async () => {
  const path = api + '/audit-log'
  await admin.patch(api + '/employees/EMP2').send({ position: 'Planner' }).expect(200)
  await admin.patch(api + '/employees/EMP2').send({ position: 'Coordinator' }).expect(200)
  const first = (await admin.get(path).query({ module: 'Management', search: 'EMP2', limit: 1 }).expect(200)).body
  assert.equal(first.entries.length, 1)
  assert.equal(first.entries[0].employeeId, 'ADMIN')
  assert.equal(first.entries[0].targetId, 'EMP2')
  assert.ok(first.modules.includes('Management'))
  assert.ok(first.nextBefore)
  const next = (await admin.get(path).query({ before: first.nextBefore, search: 'EMP2', module: 'Management' }).expect(200)).body
  assert.ok(next.entries.length > 0 && next.entries[0].id < first.entries[0].id)
  const noResults = (await admin.get(path).query({ search: '%_' }).expect(200)).body
  assert.deepEqual(noResults.entries, [])
  const log = await admin.get(path).expect(200)
  assert.doesNotMatch(log.text, /test employee password|new test password|password_hash|sessionId/i)
})

test('employee directory filters by text, department and access status', async () => {
  const account = { ...newEmployee, id: 'FILTER-ME', email: 'filter-me@example.com' }
  await admin.post(api + '/employees').send(account).expect(201)
  await admin.patch(api + '/employees/FILTER-ME').send({ disabled: true }).expect(200)

  const searched = (await admin.get(api + '/employees').query({ search: 'filter-me' }).expect(200)).body
  assert.deepEqual(searched.map((item: { id: string }) => item.id), ['FILTER-ME'])
  const department = (await admin.get(api + '/employees').query({ departmentId: 'D1' }).expect(200)).body
  assert.ok(department.some((item: { id: string }) => item.id === 'FILTER-ME'))
  const revoked = (await admin.get(api + '/employees').query({ status: 'revoked' }).expect(200)).body
  assert.ok(revoked.some((item: { id: string }) => item.id === 'FILTER-ME'))
  await admin.get(api + '/employees').query({ status: 'unknown' }).expect(400)

  await admin.delete(api + '/employees/FILTER-ME').expect(204)
})
