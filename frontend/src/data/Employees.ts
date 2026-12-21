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

export type EmployeeOption = Pick<Employee, 'id' | 'name' | 'departmentId'>
export type DepartmentOption = Pick<Department, 'id' | 'name' | 'code' | 'permissions'> & {
  canManageMembers?: boolean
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
