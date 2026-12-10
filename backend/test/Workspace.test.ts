import assert from 'node:assert/strict'
import { test } from 'node:test'
import { testAccounts } from './TestApp.js'

const { admin, employee, other, database, client, password } = await testAccounts()

test('announcements are published by admin, pending alerts visible only to reviewers', async () => {
  const announcement = { message: 'Office closed on Friday' }
  await employee.post('/api/v1/announcements').send(announcement).expect(403)
  await admin.post('/api/v1/announcements').send(announcement).expect(201)
  database.prepare(`INSERT INTO leave_requests(id,employee_id,leave_type,start_date,end_date,days,reason,created_at)
    VALUES ('L1','EMP1','annual-leave','2026-01-02','2026-01-02',1,'Private reason',CURRENT_TIMESTAMP)`).run()
  const dashboard = (await employee.get('/api/v1/dashboard').expect(200)).body
  assert.equal(dashboard.announcements[0].message, announcement.message)
  assert.deepEqual(dashboard.pending, [])
  const alerts = (await admin.get('/api/v1/notifications').expect(200)).body
  assert.equal(alerts.some((entry: any) => entry.page === 'leave-approval'), true)
  assert.doesNotMatch(JSON.stringify(alerts), /Private reason/)
  assert.deepEqual((await other.get('/api/v1/notifications')).body, [])
  assert.equal((await admin.get('/api/v1/reports/employee-report')).body.rows.length, 3)
  assert.deepEqual((await admin.get('/api/v1/reports/leave-report')).body.rows, [['Annual leave','1','0','1','0']])
  assert.deepEqual((await admin.get('/api/v1/reports/attendance-report')).body.rows, [])
})

test('an old browser tab cannot submit a form under a newly signed-in account', async () => {
  await other.post('/api/v1/attendance/clock').set('X-HRFlow-Employee', 'EMP1')
    .send({ eventType: 'in' }).expect(401)
  const history = (await other.get('/api/v1/attendance').set('X-HRFlow-Employee', 'EMP2').expect(200)).body
  assert.equal(history.clockedIn, false)
})

test('invalid or expired sessions cannot read data, including after contract expiration', async () => {
  const id = (await employee.get('/api/v1/auth/sessions')).body[0].id
  await other.delete('/api/v1/auth/sessions/' + id).expect(404)
  database.prepare("UPDATE employees SET employment_type='Contract',end_date='2000-01-01' WHERE id='EMP1'").run()
  await employee.get('/api/v1/dashboard').expect(401)
  await client().post('/api/v1/auth/login').send({ employeeId: 'EMP1', password }).expect(401)
  database.prepare("UPDATE sessions SET expires_at=0 WHERE employee_id='EMP2'").run()
  await other.get('/api/v1/dashboard').expect(401)
})
