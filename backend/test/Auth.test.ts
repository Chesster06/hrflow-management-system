import { test } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { isolatedApp } from './TestApp.js'

test('first owner setup is protected, one-time, and never exposes credentials', async () => {
  const { app, client, database } = await isolatedApp()
  const admin = client()
  const owner = { id: 'OWNER', name: 'Test Owner', department: 'Administration', position: 'Director',
    email: 'owner@example.com', password: 'test owner password' }
  const session = await admin.get('/api/v1/auth/session').expect(200)
  assert.deepEqual(session.body, { employee: null, setupRequired: true })
  const setupCode = app.locals.setupCode
  assert.ok(setupCode)
  await admin.post('/api/v1/auth/setup').send({ ...owner, setupCode: 'wrong' }).expect(403)
  await request(app).post('/api/v1/auth/setup').send({ ...owner, setupCode }).expect(403)
  await admin.post('/api/v1/auth/setup').set('Origin', 'https://untrusted.example').send({ ...owner, setupCode }).expect(403)
  const created = await admin.post('/api/v1/auth/setup').send({ ...owner, setupCode }).expect(201)
  assert.equal(created.body.employee.role, 'admin')
  assert.equal(created.body.employee.department, 'Administration')
  assert.doesNotMatch(created.text, /password|setupCode|sessionId/i)
  assert.match(created.headers['set-cookie'][0], /HttpOnly/)
  assert.match(created.headers['set-cookie'][0], /SameSite=Strict/)
  assert.notEqual((database.prepare('SELECT password_hash FROM employees').get() as any).password_hash, owner.password)
  await client().post('/api/v1/auth/setup').send({ ...owner, setupCode }).expect(409)
  await client().post('/api/v1/auth/login').send({ email: owner.email, password: owner.password }).expect(400)
  const newPassword = 'replacement password'
  const browser = client()
  await browser.post('/api/v1/auth/login').send({ employeeId: owner.id, password: owner.password }).expect(200)
  await admin.post('/api/v1/auth/password').send({ currentPassword: 'wrong', newPassword }).expect(400)
  await admin.post('/api/v1/auth/password').send({ currentPassword: owner.password, newPassword }).expect(204)
  await browser.get('/api/v1/auth/sessions').expect(401)
  await client().post('/api/v1/auth/login').send({ employeeId: owner.id, password: owner.password }).expect(401)
  await browser.post('/api/v1/auth/login').send({ employeeId: owner.id, password: newPassword }).expect(200)
  const sessions = (await admin.get('/api/v1/auth/sessions').expect(200)).body
  assert.equal(sessions.length, 2)
  await admin.delete('/api/v1/auth/sessions/' + sessions.find((entry: any) => !entry.current).id).expect(204)
  await browser.get('/api/v1/auth/sessions').expect(401)
  await admin.post('/api/v1/auth/logout').expect(204)
  await admin.get('/api/v1/auth/sessions').expect(401)
  assert.doesNotMatch(JSON.stringify(database.prepare('SELECT * FROM audit_log').all()), /test owner password|replacement password/)
  for (let index = 0; index < 12; index++) {
    await client().post('/api/v1/auth/login').send({ employeeId: 'UNKNOWN', password: 'incorrect' })
  }
  await client().post('/api/v1/auth/login').send({ employeeId: 'UNKNOWN', password: 'incorrect' }).expect(429)
})
