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

test('the system index points to real module URLs and protects HR records', async () => {
  const { app } = await isolatedApp()
  const { body } = await request(app).get('/api/v1/system').expect(200)
  assert.equal(body.modules.leave, '/api/v1/requests/leave')
  assert.equal(body.modules.payroll, '/api/v1/payslips')
  assert.equal(body.modules.reimbursement, '/api/v1/requests/reimbursement')
  assert.equal(body.modules.overtime, '/api/v1/requests/overtime')
  await request(app).get(body.modules.employees).expect(401)
})
