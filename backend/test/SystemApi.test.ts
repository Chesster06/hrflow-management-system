import assert from 'node:assert/strict'
import { test } from 'node:test'
import request from 'supertest'
import { isolatedApp } from './TestApp.js'

test('GET /api/health reports the System API as healthy', async () => {
  const { app } = await isolatedApp()
  const response = await request(app).get('/api/health')

  assert.equal(response.status, 200)
  assert.equal(response.body.status, 'ok')
  assert.equal(response.body.service, 'hrflow-management-system-api')
  assert.equal(response.body.environment, 'test')
  assert.equal(response.body.database, 'ready')
  assert.deepEqual(response.body.checks, { database: true })
  assert.equal(typeof response.body.uptimeSeconds, 'number')
  assert.match(response.body.nodeVersion, /^v\d+/)
  assert.equal(typeof response.body.timestamp, 'string')
  assert.match(response.headers['x-request-id'], /^[0-9a-f-]{36}$/)
})

test('the API keeps a safe caller-supplied request ID for tracing', async () => {
  const { app } = await isolatedApp()
  const response = await request(app).get('/api/health').set('X-Request-Id', 'support-ticket-42')
  assert.equal(response.headers['x-request-id'], 'support-ticket-42')
})

test('unsafe request IDs are replaced before they reach response metadata', async () => {
  const { app } = await isolatedApp()
  const response = await request(app).get('/api/health').set('X-Request-Id', 'bad value with spaces')

  assert.match(response.headers['x-request-id'], /^[0-9a-f-]{36}$/)
  assert.equal(response.body.requestId, undefined)
})

test('the system index points to real module URLs and protects HR records', async () => {
  const { app } = await isolatedApp()
  const { body } = await request(app).get('/api/v1/system').expect(200)
  assert.equal(body.modules.leave, '/api/v1/requests/leave')
  assert.equal(body.modules.payroll, '/api/v1/payslips')
  assert.equal(body.modules.reimbursement, '/api/v1/requests/reimbursement')
  assert.equal(body.modules.overtime, '/api/v1/requests/overtime')
  await request(app).get(body.modules.employees).expect(401)
})

test('failed requests carry a traceable error without leaking implementation details', async () => {
  const { app } = await isolatedApp()
  const response = await request(app).get('/api/does-not-exist').set('X-Request-Id', 'missing-route-7')

  assert.equal(response.status, 404)
  assert.equal(response.body.error.requestId, 'missing-route-7')
  assert.equal(response.body.error.code, 'NOT_FOUND')
  assert.doesNotMatch(response.text, /stack|node_modules|SQLITE/i)
})

test('mutating requests require the HRFlow header before reaching route handlers', async () => {
  const { app } = await isolatedApp()
  const response = await request(app).post('/api/v1/auth/logout')

  assert.equal(response.status, 403)
  assert.equal(response.body.error.message, 'Missing request header.')
  assert.match(response.body.error.requestId, /^[0-9a-f-]{36}$/)
})
