import type { Employee } from '../types/EmployeeTypes'

export type Department = {
  id: string
  name: string
  code: string
  headId: string | null
  description: string
  permissions?: string[]
}

const timeZone = 'Asia/Kuala_Lumpur'
const dateFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone })
const timeFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium', timeZone })

export function accessStatus(employee: Employee) {
  const today = dateFormatter.format(new Date())
  if (employee.disabled || (employee.endDate && employee.endDate < today)) return 'access-revoked'
  if (employee.startDate > today) return 'pending'
  return 'active'
}

export function formatTimestamp(value?: string) {
  if (!value) return ''
  // SQLite CURRENT_TIMESTAMP is UTC and has no zone suffix.
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z')
  return Number.isNaN(date.getTime()) ? '' : timeFormatter.format(date)
}
