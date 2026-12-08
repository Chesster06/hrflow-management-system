import assert from 'node:assert/strict'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import Database from 'better-sqlite3'

test('existing settings, accounts, sessions and clock events survive migration, live backup and restart', async context => {
  const directory = mkdtempSync(join(tmpdir(), 'hrflow-persistence-'))
  const file = join(directory, 'system.sqlite')
  process.env.NODE_ENV = 'test'
  process.env.DATABASE_FILE = file
  const previous = new Database(file)
  previous.exec(`
    CREATE TABLE schema_migrations(version TEXT PRIMARY KEY, applied_at TEXT DEFAULT CURRENT_TIMESTAMP);
    INSERT INTO schema_migrations(version) VALUES ('001_initial_system_schema');
    CREATE TABLE system_settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT INTO system_settings VALUES ('existing','preserve');
  `)
  previous.close()
  const { database } = await import('../src/database/Database.js')
  context.after(() => {
    if (database.open) database.close()
    for (const name of readdirSync(directory)) unlinkSync(join(directory, name))
    rmdirSync(directory)
  })

  const { createApp } = await import('../src/CreateApp.js')
  const app = createApp()
  const indexes = database.prepare(`
    SELECT name FROM sqlite_master
    WHERE type='index' AND name IN ('employees_by_name', 'audit_by_module_id', 'audit_by_created_at', 'announcements_by_author')
  `).pluck().all() as string[]
  assert.deepEqual(indexes.sort(), [
    'announcements_by_author', 'audit_by_created_at', 'audit_by_module_id', 'employees_by_name',
  ])
  const owner = request.agent(app).set('X-HRFlow', '1')
  const account = { id: 'OWNER', name: 'Test', email: 'test@example.com', department: 'Administration',
    position: 'Director', password: randomUUID(), setupCode: app.locals.setupCode }
  const setup = await owner.post('/api/v1/auth/setup').send(account).expect(201)
  const cookie = setup.headers['set-cookie'][0].split(';')[0]
  const event = (await owner.post('/api/v1/attendance/clock').send({ eventType: 'in' }).expect(201)).body
  const { backupDatabase } = await import('../src/database/Backup.js')
  const backup = await backupDatabase()
  assert.notEqual(backup, file)
  assert.equal(readdirSync(directory).some(name => name.includes('-backup-') && name.endsWith('-wal')), false)
  const copy = new Database(backup, { readonly: true, fileMustExist: true })
  try {
    assert.equal(copy.pragma('integrity_check', { simple: true }), 'ok')
    assert.equal(copy.prepare('SELECT id FROM attendance_events').pluck().get(), event.id)
    assert.equal(copy.prepare("SELECT value FROM system_settings WHERE key='existing'").pluck().get(), 'preserve')
    assert.deepEqual(copy.pragma('foreign_key_check'), [])
  } finally {
    copy.close()
  }
  database.close()
  const childResult = execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', `
    import { createApp } from './src/CreateApp.ts'
    import request from 'supertest'
    import { database } from './src/database/Database.ts'
    const app = createApp()
    const session = await request(app).get('/api/v1/auth/session').set('Cookie', process.env.TEST_COOKIE)
    const events = await request(app).get('/api/v1/attendance').set('Cookie', process.env.TEST_COOKIE)
    process.stdout.write(JSON.stringify({
      employee: session.body.employee.id, setup: session.body.setupRequired, clockedIn: events.body.clockedIn,
      count: database.prepare('SELECT count(*) FROM employees').pluck().get()
    }))
    database.close()
  `], { cwd: new URL('../', import.meta.url), encoding: 'utf8', env: { ...process.env, TEST_COOKIE: cookie } })
  assert.deepEqual(JSON.parse(childResult), { employee: 'OWNER', setup: false, clockedIn: true, count: 1 })
})
