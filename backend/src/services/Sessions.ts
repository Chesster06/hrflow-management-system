import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Request, RequestHandler, Response } from 'express'
import { environment } from '../config/Environment.js'
import { database } from '../database/Database.js'
import { accessAllowed, permissionsFor, readEmployee } from './Accounts.js'
import { getAuthenticatedUser, clientIp, type AuthenticatedUser, ApiError } from './Access.js'

const cookieName = 'hrflow_session'
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: environment.nodeEnv === 'production',
  path: '/api',
}

function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export const identifySession: RequestHandler = (request, response, next) => {
  const token = request.headers.cookie?.split(/;\s*/).find(pair => pair.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    const session = database.prepare(`
      SELECT e.id, e.name, e.email, e.role, COALESCE(e.department_id,'') AS departmentId, e.disabled,
        e.start_date, e.end_date, s.id AS sessionId, s.last_seen, s.expires_at
      FROM sessions s JOIN employees e ON e.id=s.employee_id WHERE s.token_hash=?
    `).get(tokenHash(token)) as Omit<AuthenticatedUser, 'permissions'> & {
      last_seen: number; expires_at: number; disabled: number; start_date: string; end_date: string
    } | undefined
    const now = Date.now()
    if (session && session.expires_at > now && accessAllowed(session)) {
      // Cookies are shared across tabs. Never apply a stale form to the next signed-in employee.
      const expectedEmployee = request.get('X-HRFlow-Employee')
      if (expectedEmployee && expectedEmployee !== session.id) {
        throw new ApiError(401, 'This browser switched accounts. Sign in again.')
      }
      response.locals.currentUser = { ...session, permissions: permissionsFor(session.id) }
      if (now - session.last_seen > 60_000) {
        database.prepare('UPDATE sessions SET last_seen=? WHERE id=?').run(now, session.sessionId)
      }
    } else {
      if (session) database.prepare('DELETE FROM sessions WHERE id=?').run(session.sessionId)
      response.clearCookie(cookieName, cookieOptions)
    }
  }
  next()
}

export const requireSession: RequestHandler = (request, _response, next) => {
  getAuthenticatedUser(request)
  next()
}

export function startSession(request: Request, response: Response, employeeId: string, remember: boolean) {
  const employee = readEmployee(employeeId)
  const sessionId = randomUUID()
  const token = randomBytes(32).toString('hex')
  const now = Date.now()
  const duration = (remember ? 14 * 24 : 12) * 60 * 60 * 1000
  database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
  if (response.locals.currentUser) database.prepare('DELETE FROM sessions WHERE id=?').run(getAuthenticatedUser(request).sessionId)
  database.prepare(`INSERT INTO sessions(id, token_hash, employee_id, user_agent, ip, last_seen, expires_at)
    VALUES (?,?,?,?,?,?,?)`).run(sessionId, tokenHash(token), employeeId, (request.get('User-Agent') || '').slice(0, 300),
    clientIp(request), now, now + duration)
  response.locals.currentUser = { ...employee, sessionId }
  response.cookie(cookieName, token, { ...cookieOptions, ...(remember ? { maxAge: duration } : {}) })
  return { employee, setupRequired: false }
}

export function endSession(response: Response, sessionId: string) {
  database.prepare('DELETE FROM sessions WHERE id=?').run(sessionId)
  response.clearCookie(cookieName, cookieOptions)
}

// Limit authentication work before running the password hash. Failed attempts survive restarts.
export function limitAttempts(request: Request, identity: string) {
  const now = Date.now()
  const clientIpAddress = clientIp(request)
  const key = tokenHash([clientIpAddress, request.path, identity].join('|'))
  database.prepare('DELETE FROM auth_attempts WHERE expires_at <= ?').run(now)
  const countAttempt = database.prepare(`
    INSERT INTO auth_attempts (key, attempts, expires_at) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET attempts = attempts + 1 RETURNING attempts
  `).pluck()
  const minutes = 15 * 60 * 1000
  const addressCount = countAttempt.get('ip-' + clientIpAddress, now + 60_000) as number
  if (addressCount > 60 || Number(countAttempt.get(key, now + minutes)) > 10) {
    throw new ApiError(429, 'Too many attempts. Please try again later.')
  }
  return () => database.prepare('DELETE FROM auth_attempts WHERE key=?').run(key)
}
