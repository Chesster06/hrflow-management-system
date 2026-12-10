import { test } from 'node:test'
import assert from 'node:assert/strict'
import { testAccounts } from './TestApp.js'

const { admin, employee, other, database } = await testAccounts()
const path = '/api/v1/payslips'
const pdf = Buffer.from('%PDF-1.7\n1 0 obj <</Type/Catalog>> endobj\n%%EOF')

test('payslip list is read-only, private and exact to the sen', async () => {
  database.prepare(`
    INSERT INTO payslips(id,employee_id,department_id,period,gross_sen,deductions_sen,content,published_by)
    VALUES (?,?,?,?,?,?,?,?)
  `).run('PS-EMP1-2025-12', 'EMP1', 'D1', '2025-12', 300029, 43010, pdf, 'ADMIN')
  const assignment = { employeeId: 'EMP2', month: '2026-01', content: pdf.toString('base64'), gross: '3000.29', deductions: '300.1' }
  for (const invalid of [{ gross: undefined }, { gross: '0' }, { gross: '4.123' }, { deductions: '-1' }, { deductions: '3000.30' }]) {
    await admin.post(path + '/assign').send({ ...assignment, ...invalid }).expect(400)
  }
  await employee.post(path + '/assign').send(assignment).expect(403)
  await admin.post(path + '/assign').send(assignment).expect(201)
  assert.equal((await other.get(path).expect(200)).body[0].net, '2700.19')
  const report = '/api/v1/reports/payroll-report?departmentId=D2'
  assert.deepEqual((await admin.get(report).expect(200)).body.rows, [['Engineering', '1', '3000.29', '300.10', '2700.19']])
  database.prepare("UPDATE payslips SET gross_sen=0,deductions_sen=0 WHERE employee_id='EMP2'").run()
  assert.deepEqual((await admin.get(report).expect(200)).body.rows, [['Engineering', '1', 'Incomplete', 'Incomplete', 'Incomplete']])
  await admin.post(path + '/assign').send(assignment).expect(409)
  await admin.post(path).expect(404)
  database.prepare("DELETE FROM payslips WHERE employee_id='EMP2'").run()
  const list = (await employee.get(path).expect(200)).body
  assert.equal(list.length, 1)
  assert.equal(list[0].net, '2570.19')
  assert.equal(list[0].content, undefined)
  const file = path + '/' + list[0].id + '/file'
  assert.deepEqual((await other.get(path + '?employeeId=EMP1')).body, [])
  await other.get(file).expect(404)
  const result = await employee.get(file).expect(200)
  assert.equal(result.type, 'application/pdf')
  assert.deepEqual(result.body, pdf)
  assert.equal(database.prepare('SELECT gross_sen FROM payslips').pluck().get(), 300029)
})

test('payslip uploads reject files larger than five megabytes', async () => {
  const header = Buffer.from('%PDF-')
  const footer = Buffer.from('%%EOF')
  const oversized = Buffer.concat([header, Buffer.alloc(5 * 1024 * 1024 - header.length - footer.length + 1), footer])
  const response = await admin.post(path + '/assign').send({
    employeeId: 'EMP2', month: '2026-02', content: oversized.toString('base64'),
    gross: '100', deductions: '0',
  })
  assert.equal(response.status, 400)
  assert.match(response.body.error.message, /5 MB/)
  assert.equal(database.prepare("SELECT 1 FROM payslips WHERE period='2026-02'").get(), undefined)
})

test('report grants do not allow payroll modifications, broad directory access, or PDF downloads', async () => {
  const report = '/api/v1/reports/payroll-report'
  await other.get(report).expect(403)
  database.prepare("INSERT INTO department_permissions(department_id,page) VALUES ('D2','payroll-report')").run()
  await other.get('/api/v1/reports/employee-report').expect(403)
  await other.get(report + '?from=2026-02-01&to=2026-01-31').expect(400)
  assert.deepEqual((await other.get(report + '?from=2026-01-01').expect(200)).body.rows, [])
  assert.deepEqual((await other.get(report + '?from=2025-12-01&to=2025-12-31&departmentId=D1').expect(200)).body.rows,
    [['Human Resources', '1', '3000.29', '430.10', '2570.19']])
  await other.post(path).expect(404)
  assert.deepEqual((await other.get(path)).body, [])
})
