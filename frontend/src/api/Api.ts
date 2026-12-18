import type { Employee } from '../types/EmployeeTypes'

export type Session = {
  employee: Employee | null
  setupRequired: boolean
}

let activeEmployeeId: string | undefined

export function setActiveEmployee(id?: string) {
  activeEmployeeId = id
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch('/api/v1' + path, {
    method,
    headers: {
      'X-HRFlow': '1',
      ...(activeEmployeeId ? { 'X-HRFlow-Employee': activeEmployeeId } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
    cache: 'no-store',
  })
  if (response.status === 204) return undefined as T
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event('session-expired'))
    throw new Error(result?.error?.message || 'Could not reach HRFlow. Check that the API is running.')
  }
  if (result === null) throw new Error('Invalid response from HRFlow.')
  return result as T
}
