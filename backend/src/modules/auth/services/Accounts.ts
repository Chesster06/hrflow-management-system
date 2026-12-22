import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { ApiError, localDate } from '../../../shared/Access.js'
import {
  anyEmployeesExist, deleteSetting, findEmployeeAccount, insertSettingIfMissing,
  listEmployeePermissions, readSetting,
} from '../repositories/AuthRepository.js'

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
  return listEmployeePermissions(employeeId)
}

export function readEmployee(employeeId: string) {
  const employee = findEmployeeAccount(employeeId)
  if (!employee) throw new ApiError(404, 'Employee not found.')
  return { ...employee, disabled: Boolean(employee.disabled), permissions: permissionsFor(employeeId) }
}

export function accessAllowed(account: { disabled: number; start_date: string; end_date: string }) {
  const today = localDate()
  return !account.disabled && account.start_date <= today && (!account.end_date || account.end_date >= today)
}

export function setupRequired() {
  return !anyEmployeesExist()
}

export function getOrCreateSetupCode() {
  if (!setupRequired()) return undefined

  const setupCode = randomBytes(12).toString('hex')
  insertSettingIfMissing(firstAdministratorSetupCodeKey, setupCode)
  return readSetting(firstAdministratorSetupCodeKey)
}

export function clearSetupCode() {
  deleteSetting(firstAdministratorSetupCodeKey)
}
