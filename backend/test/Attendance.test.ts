import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import request from 'supertest'
import { testAccounts } from './TestApp.js'

const { admin, employee, other, app, database } = await testAccounts()
const attendance = '/api/v1/attendance'
const clock = attendance + '/clock'
const corrections = attendance + '/corrections'
const remote = attendance + '/remote'
const period = '?startDate=2025-10-10&endDate=2025-10-10'

beforeEach(() => {
  database.exec('DELETE FROM attendance_corrections; DELETE FROM attendance_events; DELETE FROM remote_attendance_requests')
})

function addEvent(id: string, type: 'in' | 'out', time: string, date = '2025-10-10', employeeId = 'EMP1') {
  database.prepare(`INSERT INTO attendance_events (id, employee_id, event_type, work_date, event_time)
                    VALUES (?, ?, ?, ?, ?)`).run(id, employeeId, type, date, time + ':00.000')
}

const correction = { attendanceRecordId: 'A', correctedDate: '2025-10-10', correctedTime: '08:30', reason: 'Missed first scan' }
const remotePeriod = { startDate: '2026-05-21', startTime: '08:00', endDate: '2026-05-21', endTime: '17:00', remark: 'Client visit' }

test('only the session owner can clock, using the Kuala Lumpur server time and a valid event sequence', async () => {
  await request(app).get(attendance).expect(401)
  await employee.post(clock).send({ eventType: 'in', employeeId: 'EMP2', date: '2020-01-01' }).expect(400)
  await employee.post(clock).send({ eventType: 'out' }).expect(409)
  const before = Date.now()
  const first = (await employee.post(clock).send({ eventType: 'in' }).expect(201)).body
  const recorded = Date.parse(first.date + 'T' + first.time + '+08:00')
  assert.ok(recorded >= before && recorded <= Date.now())
  assert.equal(first.employeeId, 'EMP1')
  await employee.post(clock).send({ eventType: 'in' }).expect(409)
  await employee.post(clock).send({ eventType: 'out' }).expect(201)
  await employee.post(clock).send({ eventType: 'out' }).expect(409)
  await employee.post(clock).send({ eventType: 'in' }).expect(201)
  await employee.post(clock).send({ eventType: 'out' }).expect(201)
  const history = (await employee.get(attendance).expect(200)).body
  assert.deepEqual(history.records.map((record: { eventType: string }) => record.eventType), ['in', 'out', 'in', 'out'])
  assert.equal(history.clockedIn, false)
  assert.deepEqual((await other.get(attendance).expect(200)).body.records, [])
  assert.ok(database.prepare('SELECT 1 FROM audit_log WHERE target_id = ? AND employee_id = ?').get(first.id, 'EMP1'))
})

test('personal history is date filtered and an open shift outside the range still requires a clock-out', async () => {
  addEvent('A', 'in', '09:00')
  await employee.get(attendance + '?startDate=2025-02-30&endDate=2025-03-01').expect(400)
  await employee.get(attendance + '?startDate=2025-03-01&endDate=2025-02-01').expect(400)
  await other.get(attendance + period + '&employeeId=EMP1').expect(400)
  const history = (await employee.get(attendance + '?startDate=2025-10-11&endDate=2025-10-12').expect(200)).body
  assert.deepEqual(history.records, [])
  assert.equal(history.clockedIn, true)
  await employee.post(clock).send({ eventType: 'in' }).expect(409)
  await employee.post(clock).send({ eventType: 'out' }).expect(201)
})

test('a correction snapshots its own event, requires a separate reviewer and is applied exactly once', async () => {
  addEvent('A', 'in', '09:00')
  addEvent('B', 'out', '17:00')
  await other.post(corrections).send(correction).expect(404)
  await employee.post(corrections).send({ ...correction, originalTime: '10:30' }).expect(400)
  await employee.post(corrections).send({ ...correction, reason: '  ' }).expect(400)
  const pending = (await employee.post(corrections).send(correction).expect(201)).body
  assert.equal(pending.originalTime, '09:00:00.000')
  assert.equal(pending.status, 'pending')
  await employee.post(corrections).send(correction).expect(409)
  assert.deepEqual((await other.get(corrections).expect(200)).body, [])
  await other.get(corrections + '/review').expect(403)
  const decision = corrections + '/' + pending.id
  await other.patch(decision).send({ status: 'approved' }).expect(403)
  const queue = (await admin.get(corrections + '/review').expect(200)).body
  assert.equal(queue[0].id, pending.id)
  assert.equal((await employee.get(attendance + period)).body.records[0].time, '09:00:00.000')
  await admin.patch(decision).send({ status: 'approved' }).expect(204)
  await admin.patch(decision).send({ status: 'approved' }).expect(409)
  assert.equal((await employee.get(attendance + period)).body.records[0].time, '08:30:00.000')
  const settled = (await employee.get(corrections)).body[0]
  assert.equal(settled.status, 'approved')
  assert.equal(settled.originalTime, '09:00:00.000')
  assert.equal(settled.reviewerId, 'ADMIN')
  assert.ok(settled.decidedAt)
  assert.ok(database.prepare('SELECT 1 FROM audit_log WHERE target_id = ? AND employee_id = ?').get(pending.id, 'ADMIN'))
})

test('simultaneous proposals can be reviewed independently, and rejection preserves the event', async () => {
  addEvent('A', 'in', '08:00')
  addEvent('B', 'out', '10:00')
  const first = (await employee.post(corrections).send({ ...correction, correctedTime: '09:00' }).expect(201)).body
  const second = (await employee.post(corrections).send({ ...correction, attendanceRecordId: 'B' }).expect(201)).body
  await admin.patch(corrections + '/' + first.id).send({ status: 'approved' }).expect(204)
  await admin.patch(corrections + '/' + second.id).send({ status: 'approved' }).expect(204)
  await admin.patch(corrections + '/' + second.id).send({ status: 'rejected' }).expect(204)
  assert.equal((await employee.get(attendance + period)).body.records[1].time, '10:00:00.000')
})

test('an approved correction can be revoked and restores the original event', async () => {
  addEvent('A', 'in', '08:00')
  const pending = (await employee.post(corrections).send(correction).expect(201)).body
  await admin.patch(corrections + '/' + pending.id).send({ status: 'approved' }).expect(204)
  assert.equal((await employee.get(attendance + period)).body.records[0].time, '08:30:00.000')
  await admin.patch(corrections + '/' + pending.id).send({ status: 'rejected' }).expect(204)
  assert.equal((await employee.get(attendance + period)).body.records[0].time, '08:00:00.000')
  assert.equal((await employee.get(corrections)).body[0].status, 'rejected')
})

test('a correction submits and applies Clock In and Clock Out as one request', async () => {
  addEvent('A', 'in', '09:00')
  addEvent('B', 'out', '17:00')
  const pending = (await employee.post(corrections).send({
    ...correction,
    pairedAttendanceRecordId: 'B',
    pairedCorrectedDate: '2025-10-10',
    pairedCorrectedTime: '17:30',
  }).expect(201)).body
  assert.equal(pending.pairedAttendanceRecordId, 'B')
  assert.equal(pending.pairedOriginalEventType, 'out')
  await admin.patch(corrections + '/' + pending.id).send({ status: 'approved' }).expect(204)
  assert.deepEqual((await employee.get(attendance + period)).body.records.map((record: { time: string }) => record.time), ['08:30:00.000', '17:30:00.000'])
  await admin.patch(corrections + '/' + pending.id).send({ status: 'rejected' }).expect(204)
  assert.deepEqual((await employee.get(attendance + period)).body.records.map((record: { time: string }) => record.time), ['09:00:00.000', '17:00:00.000'])
})

test('correction uses the submitted date and time without range or ordering checks', async () => {
  addEvent('A', 'in', '09:00')
  addEvent('B', 'out', '17:00')
  const pending = (await employee.post(corrections).send({
    ...correction,
    correctedDate: '2999-01-01',
    correctedTime: '23:00',
    pairedAttendanceRecordId: 'B',
    pairedCorrectedDate: '2999-01-01',
    pairedCorrectedTime: '01:00',
  }).expect(201)).body
  await admin.patch(corrections + '/' + pending.id).send({ status: 'approved' }).expect(204)
  assert.deepEqual((await employee.get(attendance + '?startDate=2999-01-01&endDate=2999-01-01')).body.records.map((record: { time: string }) => record.time), ['23:00:00.000', '01:00:00.000'])
})

test('a future correction does not block the next live shift', async () => {
  addEvent('A', 'in', '09:00')
  addEvent('B', 'out', '17:00')
  const pending = (await employee.post(corrections).send({
    ...correction, correctedDate: '2999-01-01', pairedAttendanceRecordId: 'B',
    pairedCorrectedDate: '2999-01-01', pairedCorrectedTime: '17:30',
  }).expect(201)).body
  await admin.patch(corrections + '/' + pending.id).send({ status: 'approved' }).expect(204)
  const start = (await employee.post(clock).send({ eventType: 'in' }).expect(201)).body
  assert.equal(start.date, (await employee.get(attendance)).body.today)
  await employee.post(clock).send({ eventType: 'in' }).expect(409)
  await employee.post(clock).send({ eventType: 'out' }).expect(201)
  assert.equal((await employee.get(attendance)).body.clockedIn, false)
})

test('correction and remote attendance self-approval are allowed', async (context) => {
  database.prepare("INSERT INTO department_permissions(department_id,page) VALUES ('D2','correction-approval')").run()
  context.after(() => { database.prepare("DELETE FROM department_permissions WHERE department_id='D2' AND page='correction-approval'").run() })
  addEvent('A', 'in', '08:00', '2025-10-10', 'EMP2')
  const pending = (await other.post(corrections).send(correction).expect(201)).body
  await other.get(corrections + '/review').expect(200)
  await other.get(remote + '/review').expect(403)
  await other.patch(corrections + '/' + pending.id).send({ status: 'approved' }).expect(204)
  assert.equal((await other.get(corrections)).body[0].status, 'approved')
  const ownRemote = (await admin.post(remote).send(remotePeriod).expect(201)).body
  await admin.patch(remote + '/' + ownRemote.id).send({ status: 'approved' }).expect(204)
  assert.equal((await admin.get(remote)).body[0].status, 'approved')
  await admin.patch(remote + '/' + ownRemote.id).send({ status: 'rejected' }).expect(204)
  assert.equal((await admin.get(remote)).body[0].status, 'rejected')
})

test('remote periods are validated, privately listed and reviewed without creating clock events', async () => {
  await employee.post(remote).send({ ...remotePeriod, endDate: '2026-05-20' }).expect(400)
  await employee.post(remote).send({ ...remotePeriod, endTime: '08:00' }).expect(400)
  await employee.post(remote).send({ ...remotePeriod, startTime: '25:00' }).expect(400)
  await employee.post(remote).send({ ...remotePeriod, status: 'approved' }).expect(400)
  await employee.post(remote).send({ ...remotePeriod, remark: '  ' }).expect(400)
  const pending = (await employee.post(remote).send(remotePeriod).expect(201)).body
  assert.equal(pending.employeeId, 'EMP1')
  assert.equal(pending.status, 'pending')
  await employee.post(remote).send(remotePeriod).expect(409)
  assert.deepEqual((await other.get(remote).expect(200)).body, [])
  await other.get(remote + '/review').expect(403)
  const decision = remote + '/' + pending.id
  await other.patch(decision).send({ status: 'approved' }).expect(403)
  assert.equal((await admin.get(remote + '/review').expect(200)).body[0].remark, 'Client visit')
  await admin.patch(decision).send({ status: 'pending' }).expect(400)
  await admin.patch(decision).send({ status: 'approved' }).expect(204)
  await admin.patch(decision).send({ status: 'approved' }).expect(409)
  const history = (await employee.get(remote)).body
  assert.equal(history[0].status, 'approved')
  assert.equal(history[0].reviewerId, 'ADMIN')
  assert.equal(database.prepare('SELECT 1 FROM attendance_events').get(), undefined)
})

test('reports count only paired time within the range, including overnight work without invented scans', async () => {
  addEvent('A', 'in', '23:50', '2025-10-09')
  addEvent('B', 'out', '01:15')
  addEvent('C', 'in', '08:30')
  addEvent('D', 'out', '12:00')
  addEvent('E', 'in', '13:10')
  addEvent('F', 'out', '17:30')
  addEvent('G', 'in', '19:00')
  const report = attendance + '/report' + period
  const rows = (await employee.get(report).expect(200)).body
  assert.equal(rows.length, 1)
  assert.deepEqual(rows[0].clockInTimes, ['08:30', '13:10', '19:00'])
  assert.deepEqual(rows[0].clockOutTimes, ['01:15', '12:00', '17:30'])
  assert.equal(rows[0].totalWorkingMinutes, 545)
  assert.deepEqual((await other.get(report).expect(200)).body, [])
  await employee.get(attendance + '/report').expect(400)
})

test('approved overtime is summed by employee and day even without clock activity', async () => {
  const insert = database.prepare(`INSERT INTO overtime_requests
    (id, employee_id, work_date, start_time, end_time, minutes, reason, status, created_at, reviewer_id, decided_at)
    VALUES (?, ?, '2025-10-10', ?, ?, ?, 'Deployment', ?, CURRENT_TIMESTAMP, ?, ?)`)
  insert.run('OT1', 'EMP1', '17:00', '17:30', 30, 'approved', 'ADMIN', '2025-10-11')
  insert.run('OT2', 'EMP1', '17:45', '18:30', 45, 'approved', 'ADMIN', '2025-10-11')
  insert.run('OT3', 'EMP1', '19:00', '20:00', 60, 'pending', null, null)
  insert.run('OT4', 'EMP2', '17:00', '19:00', 120, 'approved', 'ADMIN', '2025-10-11')
  const rows = (await employee.get(attendance + '/report' + period).expect(200)).body
  assert.deepEqual(rows, [
    { date: '2025-10-10', clockInTimes: [], clockOutTimes: [], totalWorkingMinutes: 0, overtimeMinutes: 75 },
  ])
})
