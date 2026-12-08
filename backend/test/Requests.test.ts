import assert from 'node:assert/strict'
import { test } from 'node:test'
import request from 'supertest'
import { testAccounts } from './TestApp.js'

const { admin, employee, other, app, database } = await testAccounts()
const root = '/api/v1/requests'
const leave = { leaveType: 'annual-leave', startDate: '2028-02-28', endDate: '2028-03-01', reason: 'Family trip' }
const claim = { claimType: 'Travel', expenseDate: '2026-01-10', amount: '10.29', description: 'Train' }
const overtime = { workDate: '2026-01-10', startTime: '18:05', endTime: '20:20', reason: 'Month end' }
const receipt = {
  name: 'receipt.png',
  type: 'image/png',
  base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
}

test('leave uses the signed-in employee and inclusive calendar days including leap day', async () => {
  const url = root + '/leave'
  await request(app).get(url).expect(401)
  await employee.post(url).send({ ...leave, employeeId: 'EMP2', status: 'approved', days: 50 }).expect(400)
  const { body } = await employee.post(url).send(leave).expect(201)
  assert.equal(body.days, 3)
  assert.equal(body.status, 'pending')
  assert.equal(body.employeeId, 'EMP1')
  assert.equal(body.startDate, '2028-02-28')
  assert.deepEqual((await employee.get(url).expect(200)).body, [body])
  assert.deepEqual((await other.get(url).expect(200)).body, [])
  await employee.post(url).send({ ...leave, leaveType: 'sick-leave', startDate: leave.endDate }).expect(409)
})

test('employees can cancel their own pending leave request', async () => {
  const url = root + '/leave'
  const { body } = await employee.post(url).send({ ...leave, startDate: '2029-05-01', endDate: '2029-05-02', attachments: [receipt] }).expect(201)
  const cancelPath = url + '/' + body.id + '/cancel'
  const attachmentPath = root + '/attachments/' + body.attachments[0].id
  await other.post(cancelPath).expect(403)
  await employee.post(cancelPath).expect(200)
  await employee.get(attachmentPath).expect(404)
  assert.deepEqual((await employee.get(url).expect(200)).body.find((item: { id: string }) => item.id === body.id), undefined)
  assert.ok(database.prepare('SELECT 1 FROM audit_log WHERE action = ? AND target_id = ?').get('Cancelled leave request', body.id))
  await employee.post(cancelPath).expect(404)
})

test('invalid dates, categories, intervals and empty reasons cannot be submitted', async () => {
  for (const change of [{ startDate: '2028-02-30' }, { endDate: '2028-02-27' }, { leaveType: 'other' }, { reason: '  ' }]) {
    await employee.post(root + '/leave').send({ ...leave, ...change }).expect(400)
  }
  for (const change of [{ workDate: '2026-02-29' }, { startTime: '23:60' }, { endTime: '18:05' }, { endTime: '17:45' }, { minutes: 900 }, { reason: '' }]) {
    await employee.post(root + '/overtime').send({ ...overtime, ...change }).expect(400)
  }
})

test('claims require a positive decimal amount in ringgit and persist exact integer sen', async () => {
  const url = root + '/reimbursement'
  for (const amount of ['-1', '0.00', '1.009', '1e5', '99999999999999999', 'NaN']) {
    await employee.post(url).send({ ...claim, amount }).expect(400)
  }
  await employee.post(url).send({ ...claim, claimType: '  ' }).expect(400)
  await employee.post(url).send({ ...claim, expenseDate: '10/01/2026' }).expect(400)
  const { body } = await employee.post(url).send(claim).expect(201)
  assert.equal(body.amountSen, 1029)
  assert.equal(body.expenseDate, claim.expenseDate)
  assert.deepEqual(database.prepare('SELECT amount_sen, employee_id FROM reimbursement_claims WHERE id = ?').get(body.id),
    { amount_sen: 1029, employee_id: 'EMP1' })
})

test('overtime minutes come from server-validated times and exclude overlapping requests', async () => {
  const url = root + '/overtime'
  const { body } = await employee.post(url).send(overtime).expect(201)
  assert.equal(body.minutes, 135)
  await employee.post(url).send({ ...overtime, startTime: '19:30' }).expect(409)
  await employee.post(url).send({ ...overtime, startTime: '20:20', endTime: '20:30' }).expect(201)
  await admin.post(url + '/' + body.id + '/decision').send({ status: 'approved' }).expect(200)
  assert.deepEqual(database.prepare('SELECT employee_id, work_date, minutes, status FROM overtime_requests WHERE id = ?').get(body.id),
    { employee_id: 'EMP1', work_date: '2026-01-10', minutes: 135, status: 'approved' })
  await employee.post(url).send(overtime).expect(409)
})

test('employees can cancel their own pending overtime request', async () => {
  const url = root + '/overtime'
  const { body } = await employee.post(url).send({ ...overtime, workDate: '2029-06-01' }).expect(201)
  const cancelPath = url + '/' + body.id + '/cancel'
  await other.post(cancelPath).expect(403)
  const cancelled = await employee.post(cancelPath).expect(200)
  assert.equal(cancelled.body.cancelled, true)
  assert.deepEqual((await employee.get(url).expect(200)).body.find((item: { id: string }) => item.id === body.id), undefined)
  assert.ok(database.prepare('SELECT 1 FROM audit_log WHERE action = ? AND target_id = ?').get('Cancelled overtime request', body.id))
  await employee.post(cancelPath).expect(404)
})

test('leave self-review and revocation require approval permission and preserve attachments', async () => {
  const url = root + '/leave'
  const { body } = await admin.post(url).send({ ...leave, startDate: '2029-01-01', endDate: '2029-01-01', attachments: [receipt] }).expect(201)
  const path = url + '/' + body.id
  const { runMigrations } = await import('../src/database/RunMigrations.js')
  database.prepare("DELETE FROM schema_migrations WHERE version = '012_leave_self_review'").run()
  runMigrations()
  assert.deepEqual(database.pragma('foreign_key_check'), [])
  assert.equal((await admin.get(root + '/attachments/' + body.attachments[0].id).expect(200)).body.toString('base64'), receipt.base64)
  await admin.post(path + '/revoke').expect(409)
  const approved = await admin.post(path + '/decision').send({ status: 'approved' }).expect(200)
  assert.equal(approved.body.reviewerId, 'ADMIN')
  await other.post(path + '/revoke').expect(403)
  await admin.post(path + '/decision').send({ status: 'rejected' }).expect(409)
  const revoked = await admin.post(path + '/revoke').expect(200)
  assert.equal(revoked.body.status, 'rejected')
  await admin.post(path + '/revoke').expect(409)
})

for (const [kind, submission] of Object.entries({ leave, reimbursement: claim, overtime })) {
  test(kind + ' review requires permission and rejects duplicate decisions', async () => {
    const url = root + '/' + kind
    const { body } = await admin.post(url).send(submission).expect(201)
    const decision = url + '/' + body.id + '/decision'
    await other.get(url + '/review').expect(403)
    await other.post(decision).send({ status: 'approved' }).expect(403)
    if (kind === 'reimbursement' || kind === 'overtime') {
      const selfApproved = await admin.post(decision).send({ status: 'approved' }).expect(200)
      assert.equal(selfApproved.body.reviewerId, 'ADMIN')
      await admin.post(decision).send({ status: 'rejected' }).expect(409)
      if (kind === 'reimbursement') {
        const revoked = await admin.post(url + '/' + body.id + '/revoke').expect(200)
        assert.equal(revoked.body.status, 'rejected')
        assert.equal(revoked.body.reviewerId, 'ADMIN')
        await admin.post(url + '/' + body.id + '/revoke').expect(409)
      }
      return
    }
    assert.deepEqual((await other.get(url).expect(200)).body, [])
    database.prepare('INSERT INTO department_permissions (department_id, page) VALUES (?, ?)').run('D2', kind === 'overtime' ? 'ot-approval' : kind + '-approval')
    try {
      const queue = (await other.get(url + '/review').expect(200)).body
      assert.ok(queue.some((item: { id: string }) => item.id === body.id))
      await other.post(decision).send({ status: 'pending' }).expect(400)
      const result = await other.post(decision).send({ status: 'rejected' }).expect(200)
      assert.equal(result.body.status, 'rejected')
      assert.equal(result.body.reviewerId, 'EMP2')
      assert.ok(result.body.decidedAt)
      await other.post(decision).send({ status: 'approved' }).expect(409)
      const history = (await admin.get(url).expect(200)).body
      assert.deepEqual(history.find((item: { id: string }) => item.id === body.id), result.body)
      assert.deepEqual(database.prepare('SELECT employee_id FROM audit_log WHERE target_id = ? ORDER BY id').all(body.id),
        [{ employee_id: 'ADMIN' }, { employee_id: 'EMP2' }])
    } finally {
      database.prepare("DELETE FROM department_permissions WHERE department_id = 'D2'").run()
    }
  })
}

test('attachment bytes are private to the submitter and reviewers of the correct kind', async () => {
  const { body } = await employee.post(root + '/reimbursement').send({ ...claim, attachments: [receipt] }).expect(201)
  const file = body.attachments[0]
  assert.equal(file.name, 'receipt.png')
  assert.equal(file.size, Buffer.from(receipt.base64, 'base64').length)
  assert.ok(!JSON.stringify((await admin.get(root + '/reimbursement/review').expect(200)).body).includes(receipt.base64))
  const url = root + '/attachments/' + file.id
  await request(app).get(url).expect(401)
  await other.get(url).expect(404)
  database.prepare("INSERT INTO department_permissions (department_id, page) VALUES ('D2', 'leave-approval')").run()
  try {
    await other.get(url).expect(404)
    const medical = await employee.post(root + '/leave').send({
      ...leave, leaveType: 'sick-leave', startDate: '2028-04-01', endDate: '2028-04-01', attachments: [receipt],
    }).expect(201)
    await other.get(root + '/attachments/' + medical.body.attachments[0].id).expect(200)
  } finally {
    database.prepare("DELETE FROM department_permissions WHERE department_id = 'D2'").run()
  }
  for (const viewer of [employee, admin]) {
    const response = await viewer.get(url).expect(200)
    assert.equal(response.type, 'image/png')
    assert.match(response.headers['cache-control'], /no-store/)
    assert.match(response.headers['content-disposition'], /attachment/)
    assert.deepEqual(response.body, Buffer.from(receipt.base64, 'base64'))
  }
})

test('invalid uploads never leave partial claims or files behind', async () => {
  const url = root + '/reimbursement'
  const before = (await employee.get(url).expect(200)).body
  const invalidFiles = [
    { ...receipt, name: '../receipt.png' },
    { ...receipt, name: 'receipt.html' },
    { ...receipt, type: 'text/html' },
    { ...receipt, base64: receipt.base64 + '!' },
    { ...receipt, base64: Buffer.from('<svg></svg>').toString('base64') },
    { ...receipt, base64: Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64') },
  ]
  for (const file of invalidFiles) {
    await employee.post(url).send({ ...claim, attachments: [receipt, file] }).expect(400)
  }
  await employee.post(url).send({ ...claim, attachments: Array(6).fill(receipt) }).expect(400)
  assert.deepEqual((await employee.get(url).expect(200)).body, before)
})
