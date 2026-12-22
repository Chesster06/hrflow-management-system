import { isIP } from 'node:net'
import type { Request } from 'express'
import { database } from '../database/Database.js'

export type AuthenticatedUser = {
  id: string
  name: string
  email: string
  role: 'admin' | 'employee'
  permissions: string[]
  departmentId: string
  sessionId: string
}

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
  }
}

export function getAuthenticatedUser(request: Request): AuthenticatedUser {
  const currentUser = request.res?.locals.currentUser
  if (!currentUser) throw new ApiError(401, 'Please sign in again.')
  return currentUser
}

export function hasPermission(currentUser: AuthenticatedUser, requiredPermission: string) {
  return currentUser.role === 'admin' || currentUser.permissions.includes(requiredPermission)
}

export function requirePermission(currentUser: AuthenticatedUser, requiredPermission: string) {
  if (!hasPermission(currentUser, requiredPermission)) throw new ApiError(403, 'You do not have access to this action.')
}

function normalizeIp(value: string) {
  const address = value.trim().replace(/^\[|\]$/g, '')
  const normalized = address.startsWith('::ffff:') ? address.slice(7) : address
  return isIP(normalized) ? normalized : ''
}

/** Express resolves the chain from the socket using the configured trusted hops. */
export function clientIp(request: Request) {
  return normalizeIp(request.ip || '') || normalizeIp(request.socket.remoteAddress || '') || 'unknown'
}

export function audit(request: Request, action: string, module: string, targetId: string) {
  database.prepare('INSERT INTO audit_log(employee_id,action,module,target_id,ip) VALUES (?,?,?,?,?)')
    .run(getAuthenticatedUser(request).id, action, module, targetId, clientIp(request))
}

const dateFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' })

export function localDate(now = new Date()): string {
  return dateFormatter.format(now)
}
