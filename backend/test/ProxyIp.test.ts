import assert from 'node:assert/strict'
import { test } from 'node:test'
import request from 'supertest'
import { testAccounts } from './TestApp.js'

test('one trusted local proxy uses its nearest address for sessions and audit entries', async () => {
  process.env.TRUST_PROXY_HOPS = '1'
  const { app, database, password } = await testAccounts()
  await request(app).post('/api/v1/auth/login')
    .set('X-HRFlow', '1')
    .set('X-Forwarded-For', '192.0.2.9, 198.51.100.32')
    .send({ employeeId: 'EMP1', password }).expect(200)
  for (const table of ['audit_log', 'sessions']) {
    const last = database.prepare(`SELECT ip FROM ${table} WHERE employee_id='EMP1' ORDER BY rowid DESC LIMIT 1`).pluck().get()
    assert.equal(last, '198.51.100.32')
  }
})
