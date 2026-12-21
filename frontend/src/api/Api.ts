import type { Employee } from '../types/EmployeeTypes'

export type Session = {
  employee: Employee | null
  setupRequired: boolean
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly requestId?: string

  constructor(message: string, status: number, code?: string, requestId?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
  }
}

export function errorMessage(reason: unknown, fallback = 'Something went wrong. Please try again.') {
  if (!(reason instanceof Error)) return fallback
  if (reason instanceof ApiError && reason.requestId) return `${reason.message} (Reference: ${reason.requestId})`
  return reason.message || fallback
}

let activeEmployeeId: string | undefined
const REQUEST_TIMEOUT_MS = 20_000

export function setActiveEmployee(employeeId?: string) {
  activeEmployeeId = employeeId
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  let response: Response
  try {
    response = await fetch('/api/v1' + path, {
      method,
      headers: {
        'X-HRFlow': '1',
        ...(activeEmployeeId ? { 'X-HRFlow-Employee': activeEmployeeId } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    })
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === 'AbortError') {
      throw new ApiError('HRFlow took too long to respond. Please try again.', 408, 'REQUEST_TIMEOUT')
    }
    throw reason
  } finally {
    window.clearTimeout(timeout)
  }
  if (response.status === 204) return undefined as T
  const responseBody = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event('session-expired'))
    throw new ApiError(
      responseBody?.error?.message || 'Could not reach HRFlow. Check that the API is running.',
      response.status,
      responseBody?.error?.code,
      responseBody?.error?.requestId,
    )
  }
  if (responseBody === null) throw new Error('Invalid response from HRFlow.')
  return responseBody as T
}
