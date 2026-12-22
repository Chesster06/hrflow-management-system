import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { ApiError, localDate } from './Access.js'

export const standardPages = [
  'employee-profile',
  'my-attendance', 'attendance-record', 'attendance-correction', 'correction-approval',
  'remote-attendance', 'remote-attendance-approval',
  'annual-leave', 'sick-leave', 'emergency-leave', 'unpaid-leave', 'leave-approval',
  'payslip', 'assign-payslip', 'reimbursement-claim', 'reimbursement-list', 'reimbursement-approval', 'ot-allowance', 'ot-approval',
  'employee-report', 'attendance-report', 'leave-report', 'payroll-report', 'overtime-report', 'reimbursement-report',
] as const

export const managementPages = [
  'all-employees', 'all-departments', 'add-employee', 'manage-permissions', 'create-department', 'audit-trail',
] as const

export const grantablePages = [...standardPages, ...managementPages] as const

export const passwordSchema = z.string().min(10).max(128).refine(value => value.trim().length >= 10, {
  message: 'Use at least 10 characters for your password.',
})

const firstAdministratorSetupCodeKey = 'first_administrator_setup_code'

function deriveKey(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key))
  })
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const key = await deriveKey(password, salt)
  return ['scrypt-v1', salt, key.toString('hex')].join('$')
}

export async function passwordMatches(password: string, stored?: string) {
  const [version, salt, hash] = (stored || '').split('$')
  const actual = await deriveKey(password, salt || 'missing-account')
  const expected = Buffer.from(hash || '', 'hex')
  return version === 'scrypt-v1' && expected.length === actual.length && timingSafeEqual(actual, expected)
}

export function permissionsFor(employeeId: string) {
  return database.prepare(`
    SELECT dp.page
    FROM department_permissions dp
    JOIN employees e ON e.department_id = dp.department_id
    WHERE e.id = ?
    ORDER BY dp.page
  `).pluck().all(employeeId) as string[]
}

export function readEmployee(employeeId: string) {
  const employee = database.prepare(`
    SELECT e.id, e.name, e.email, e.phone, e.role, e.nationality, e.position, e.disabled,
      COALESCE(e.department_id,'') AS departmentId, COALESCE(d.name,'Unassigned') AS department,
      e.employment_type AS employmentType,
      e.start_date AS startDate, e.end_date AS endDate, e.work_location AS workLocation,
      e.work_schedule AS workSchedule, COALESCE(e.manager_id,'') AS managerId,
      COALESCE(m.name,'') AS managerName, e.updated_at AS updatedAt
    FROM employees e LEFT JOIN departments d ON d.id=e.department_id
    LEFT JOIN employees m ON m.id=e.manager_id WHERE e.id=?
  `).get(employeeId) as {
    id: string; name: string; email: string; phone: string; role: 'admin' | 'employee'; nationality: string
    position: string; disabled: number; departmentId: string; department: string; employmentType: string
    startDate: string; endDate: string; workLocation: string; workSchedule: string
    managerId: string; managerName: string; updatedAt: string
  } | undefined
  if (!employee) throw new ApiError(404, 'Employee not found.')
  return { ...employee, disabled: Boolean(employee.disabled), permissions: permissionsFor(employeeId) }
}

export function accessAllowed(account: { disabled: number; start_date: string; end_date: string }) {
  const today = localDate()
  return !account.disabled && account.start_date <= today && (!account.end_date || account.end_date >= today)
}

export function setupRequired() {
  return !database.prepare('SELECT 1 FROM employees LIMIT 1').get()
}

export function getOrCreateSetupCode() {
  if (!setupRequired()) return undefined

  const setupCode = randomBytes(12).toString('hex')
  database.prepare('INSERT OR IGNORE INTO system_settings (key, value) VALUES (?, ?)')
    .run(firstAdministratorSetupCodeKey, setupCode)

  return database.prepare('SELECT value FROM system_settings WHERE key = ?')
    .pluck().get(firstAdministratorSetupCodeKey) as string | undefined
}

export function clearSetupCode() {
  database.prepare('DELETE FROM system_settings WHERE key = ?').run(firstAdministratorSetupCodeKey)
}
