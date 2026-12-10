export const systemModules = {
  system: '/api/v1/system',
  session: '/api/v1/auth/session',
  dashboard: '/api/v1/dashboard',
  profile: '/api/v1/profile',
  departments: '/api/v1/departments',
  employees: '/api/v1/employees',
  attendance: '/api/v1/attendance',
  leave: '/api/v1/requests/leave',
  reimbursement: '/api/v1/requests/reimbursement',
  overtime: '/api/v1/requests/overtime',
  payroll: '/api/v1/payslips',
  reports: '/api/v1/reports/:page',
  audit: '/api/v1/audit-log',
} as const

export type SystemOverview = {
  service: string
  version: string
  environment: string
  modules: typeof systemModules
}
