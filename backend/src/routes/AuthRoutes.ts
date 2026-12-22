import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { accessAllowed, clearSetupCode, hashPassword, passwordMatches, passwordSchema, readEmployee, setupRequired } from '../services/Accounts.js'
import { getAuthenticatedUser, ApiError, audit } from '../services/Access.js'
import { endSession, limitAttempts, requireSession, startSession } from '../services/Sessions.js'

const router = Router()
const textField = z.string().trim().min(1).max(120)
const workEmail = z.string().trim().max(254).toLowerCase().pipe(z.email())
const employeeIdField = z.string().trim().regex(/^[a-zA-Z0-9_-]{1,32}$/, 'Enter a valid employee ID.')
const setupFields = z.strictObject({
  setupCode: z.string().trim().max(128),
  id: z.string().trim().regex(/^[a-zA-Z0-9_-]{1,32}$/),
  name: textField, department: z.string().trim().max(120).default(''),
  position: textField, email: workEmail, password: passwordSchema,
})

router.get('/session', (request, response) => {
  const employee = response.locals.currentUser ? readEmployee(getAuthenticatedUser(request).id) : null
  response.json({ employee, setupRequired: !employee && setupRequired() })
})

router.post('/setup', async (request, response) => {
  if (!setupRequired()) throw new ApiError(409, 'Setup has already been completed.')
  const clearAttempts = limitAttempts(request, 'setup')
  const fields = setupFields.parse(request.body)
  const storedSetupCode = database.prepare("SELECT value FROM system_settings WHERE key='first_administrator_setup_code'")
    .pluck().get() as string | undefined
  if (!storedSetupCode || fields.setupCode !== storedSetupCode) {
    throw new ApiError(403, 'Check the setup code in the backend terminal.')
  }
  const passwordHash = await hashPassword(fields.password)
  const createdSession = database.transaction(() => {
    if (!setupRequired()) throw new ApiError(409, 'Setup has already been completed.')
    const departmentId = fields.department ? randomUUID() : null
    if (departmentId) database.prepare("INSERT INTO departments(id,code,name) VALUES (?,'HQ',?)").run(departmentId, fields.department)
    database.prepare(`INSERT INTO employees (id,name,email,password_hash,role,department_id,position)
      VALUES (?,?,?,?,'admin',?,?)`).run(fields.id, fields.name, fields.email, passwordHash, departmentId, fields.position)
    const session = startSession(request, response, fields.id, false)
    clearSetupCode()
    audit(request, 'Created first administrator', 'Account', fields.id)
    clearAttempts()
    return session
  }).immediate()
  delete request.app.locals.setupCode
  response.status(201).json(createdSession)
})

router.post('/login', async (request, response) => {
  const { employeeId, password, remember } = z.strictObject({
    employeeId: employeeIdField, password: z.string().min(1).max(128), remember: z.boolean().default(false),
  }).parse(request.body)
  const clearAttempts = limitAttempts(request, employeeId)
  const credentials = database.prepare('SELECT id,password_hash FROM employees WHERE id=? COLLATE NOCASE')
    .get(employeeId) as { id: string; password_hash: string } | undefined
  const valid = await passwordMatches(password, credentials?.password_hash)
  const denied = new ApiError(401, 'Incorrect employee ID or password, or this account is inactive.')
  if (!valid || !credentials) throw denied
  const session = database.transaction(() => {
    const account = database.prepare(`SELECT disabled,start_date,end_date FROM employees WHERE id=? AND password_hash=?`)
      .get(credentials.id, credentials.password_hash) as Parameters<typeof accessAllowed>[0] | undefined
    if (!account || !accessAllowed(account)) throw denied
    clearAttempts()
    const session = startSession(request, response, credentials.id, remember)
    audit(request, 'Signed in', 'Account', credentials.id)
    return session
  }).immediate()
  response.json(session)
})

router.use(requireSession)

router.post('/logout', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  database.transaction(() => {
    audit(request, 'Signed out', 'Account', currentUser.id)
    endSession(response, currentUser.sessionId)
  })()
  response.sendStatus(204)
})

router.get('/sessions', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const sessions = database.prepare(`
    SELECT id, user_agent AS userAgent, ip, last_seen, expires_at FROM sessions
    WHERE employee_id=? AND expires_at>? ORDER BY id=? DESC, last_seen DESC
  `).all(currentUser.id, Date.now(), currentUser.sessionId) as Array<{
    id: string; userAgent: string; ip: string; last_seen: number; expires_at: number
  }>
  response.json(sessions.map(session => ({
    id: session.id, current: session.id === currentUser.sessionId, userAgent: session.userAgent, ip: session.ip,
    lastSeen: new Date(session.last_seen).toISOString(), expiresAt: new Date(session.expires_at).toISOString(),
  })))
})

router.delete('/sessions/:id', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const sessionId = request.params.id
  database.transaction(() => {
    if (sessionId === currentUser.sessionId) endSession(response, sessionId)
    else if (!database.prepare('DELETE FROM sessions WHERE id=? AND employee_id=?').run(sessionId, currentUser.id).changes) {
      throw new ApiError(404, 'Session not found.')
    }
    audit(request, 'Ended session', 'Account', currentUser.id)
  })()
  response.sendStatus(204)
})

router.post('/password', async (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  const clearAttempts = limitAttempts(request, currentUser.id)
  const { currentPassword, newPassword } = z.strictObject({
    currentPassword: z.string().min(1).max(128), newPassword: passwordSchema,
  }).parse(request.body)
  const stored = database.prepare('SELECT password_hash FROM employees WHERE id=?').pluck().get(currentUser.id) as string
  if (!await passwordMatches(currentPassword, stored)) throw new ApiError(400, 'Current password is incorrect.')
  if (currentPassword === newPassword) throw new ApiError(400, 'Choose a different password.')
  const newHash = await hashPassword(newPassword)
  database.transaction(() => {
    const updated = database.prepare(`
      UPDATE employees SET password_hash=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=? AND password_hash=? AND EXISTS (SELECT 1 FROM sessions WHERE id=? AND expires_at>?)
    `).run(newHash, currentUser.id, stored, currentUser.sessionId, Date.now())
    if (!updated.changes) throw new ApiError(401, 'Please sign in again.')
    database.prepare('DELETE FROM sessions WHERE employee_id=?').run(currentUser.id)
    startSession(request, response, currentUser.id, false)
    audit(request, 'Changed password', 'Account', currentUser.id)
    clearAttempts()
  })()
  response.sendStatus(204)
})

export default router
