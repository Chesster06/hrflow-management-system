import type { Employee } from '../types/EmployeeTypes'
import { formatMalaysiaTimestamp, malaysiaToday } from '../utils/DateFormat'

export type Department = {
  id: string
  name: string
  code: string
  headId: string | null
  description: string
  permissions?: string[]
}

export function accessStatus(employee: Employee) {
  const today = malaysiaToday()
  if (employee.disabled || (employee.endDate && employee.endDate < today)) return 'access-revoked'
  if (employee.startDate > today) return 'pending'
  return 'active'
}

export function formatTimestamp(value?: string) {
  return formatMalaysiaTimestamp(value)
}
