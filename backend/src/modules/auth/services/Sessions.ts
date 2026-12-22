import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Request, RequestHandler, Response } from 'express'
import { environment } from '../../../config/Environment.js'
import { accessAllowed, permissionsFor, readEmployee } from './Accounts.js'
import { getAuthenticatedUser, clientIp, type AuthenticatedUser, ApiError } from '../../../shared/Access.js'
import {
  deleteAuthenticationAttempt, deleteExpiredSessions, deleteSession, findSessionAccount,
  incrementAuthenticationAttempt, insertSession, removeExpiredAuthenticationAttempts, updateSessionLastSeen,
} from '../repositories/AuthRepository.js'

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
    const session = findSessionAccount(tokenHash(token)) as Omit<AuthenticatedUser, 'permissions'> & {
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
        updateSessionLastSeen(session.sessionId, now)
      }
    } else {
      if (session) deleteSession(session.sessionId)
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
  deleteExpiredSessions(now)
  if (response.locals.currentUser) deleteSession(getAuthenticatedUser(request).sessionId)
  insertSession({ id: sessionId, tokenHash: tokenHash(token), employeeId,
    userAgent: (request.get('User-Agent') || '').slice(0, 300), ip: clientIp(request),
    lastSeen: now, expiresAt: now + duration })
  response.locals.currentUser = { ...employee, sessionId }
  response.cookie(cookieName, token, { ...cookieOptions, ...(remember ? { maxAge: duration } : {}) })
  return { employee, setupRequired: false }
}

export function endSession(response: Response, sessionId: string) {
  deleteSession(sessionId)
  response.clearCookie(cookieName, cookieOptions)
}

// Limit authentication work before running the password hash. Failed attempts survive restarts.
export function limitAttempts(request: Request, identity: string) {
  const now = Date.now()
  const clientIpAddress = clientIp(request)
  const key = tokenHash([clientIpAddress, request.path, identity].join('|'))
  removeExpiredAuthenticationAttempts(now)
  const minutes = 15 * 60 * 1000
  const addressCount = incrementAuthenticationAttempt('ip-' + clientIpAddress, now + 60_000)
  if (addressCount > 60 || incrementAuthenticationAttempt(key, now + minutes) > 10) {
    throw new ApiError(429, 'Too many attempts. Please try again later.')
  }
  return () => deleteAuthenticationAttempt(key)
}
