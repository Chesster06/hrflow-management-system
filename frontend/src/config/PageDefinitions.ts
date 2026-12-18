import type { PageKey } from '../types/PageTypes'

export function pagePath(page: PageKey) {
  return '/' + page
}

export function pageFromPath(path: string): PageKey | null {
  if (path === '/') return 'dashboard'
  const key = path.slice(1).replace(/\/$/, '')
  return path.startsWith('/') && Object.hasOwn(pageDefinitions, key) ? key as PageKey : null
}

export type PageDefinition = {
  eyebrow: string
  title: string
  description: string
}

export const pageDefinitions: Record<PageKey, PageDefinition> = {
  'employee-profile': {
    eyebrow: 'EMPLOYEE',
    title: 'Employee Profile',
    description: 'View your personal and employment information.',
  },
  dashboard: {
    eyebrow: 'OVERVIEW',
    title: 'Dashboard',
    description: 'Welcome back. Here’s your workspace at a glance.',
  },
  settings: {
    eyebrow: 'SECURITY',
    title: 'Settings',
    description: 'Manage password, sign-in protection and active sessions for your HRFlow account.',
  },
  'help-and-support': {
    eyebrow: 'HELP CENTER',
    title: 'Help and Support',
    description: 'Find quick answers and helpful guides for using HRFlow.',
  },
  'all-employees': {
    eyebrow: 'MANAGEMENT',
    title: 'All Employees',
    description: 'View and manage all employee profiles in the organization.',
  },
  'all-departments': {
    eyebrow: 'MANAGEMENT',
    title: 'All Departments',
    description: 'View and manage all departments in the organization.',
  },
  'add-employee': {
    eyebrow: 'MANAGEMENT',
    title: 'Add Employee',
    description: 'Create a new employee profile and assign their work details.',
  },
  'manage-permissions': {
    eyebrow: 'MANAGEMENT',
    title: 'Manage Permission',
    description: 'Choose which sidebar pages each department can access.',
  },
  'create-department': {
    eyebrow: 'MANAGEMENT',
    title: 'Create Department',
    description: 'Organize employees into clear departments and teams.',
  },
  'audit-trail': {
    eyebrow: 'MANAGEMENT',
    title: 'Audit Trail',
    description: 'Review system activity and administrative changes.',
  },
  'employee-report': {
    eyebrow: 'REPORTS',
    title: 'Employee Report',
    description: 'Review employee headcount, status and department summaries.',
  },
  'attendance-report': {
    eyebrow: 'REPORTS',
    title: 'Attendance Report',
    description: 'Review attendance summaries across departments and periods.',
  },
  'my-attendance': {
    eyebrow: 'ATTENDANCE',
    title: 'My Attendance',
    description: 'Clock in or out and review every attendance event from the current week.',
  },
  'attendance-record': {
    eyebrow: 'ATTENDANCE',
    title: 'Attendance Record',
    description: 'View and print the attendance summary report.',
  },
  'remote-attendance': {
    eyebrow: 'ATTENDANCE',
    title: 'Remote Attendance',
    description: 'Request attendance access when working outside the office.',
  },
  'remote-attendance-approval': {
    eyebrow: 'ATTENDANCE',
    title: 'Remote Attendance Approval',
    description: 'Review and approve remote attendance requests from employees.',
  },
  'attendance-correction': {
    eyebrow: 'ATTENDANCE',
    title: 'Attendance Correction',
    description: 'Request a correction when an attendance event needs to be updated.',
  },
  'correction-approval': {
    eyebrow: 'ATTENDANCE',
    title: 'Correction Approval',
    description: 'Review attendance correction requests from all employees.',
  },
  'leave-report': {
    eyebrow: 'REPORTS',
    title: 'Leave Report',
    description: 'Review leave usage and approval summaries.',
  },
  'payroll-report': {
    eyebrow: 'REPORTS',
    title: 'Payroll Report',
    description: 'Review payroll totals and processing summaries.',
  },
  'overtime-report': {
    eyebrow: 'REPORTS',
    title: 'Overtime Report',
    description: 'Review overtime requests, approvals and paid hours by department.',
  },
  'reimbursement-report': {
    eyebrow: 'REPORTS',
    title: 'Reimbursement Report',
    description: 'Review reimbursement claims, approval status and approved expenses.',
  },
  'annual-leave': {
    eyebrow: 'LEAVE MANAGEMENT',
    title: 'Annual Leave',
    description: 'Submit and review your own annual leave requests.',
  },
  'sick-leave': {
    eyebrow: 'LEAVE MANAGEMENT',
    title: 'Sick Leave',
    description: 'Submit and review your own sick leave requests.',
  },
  'emergency-leave': {
    eyebrow: 'LEAVE MANAGEMENT',
    title: 'Emergency Leave',
    description: 'Submit and review your own emergency leave requests.',
  },
  'unpaid-leave': {
    eyebrow: 'LEAVE MANAGEMENT',
    title: 'Unpaid Leave',
    description: 'Submit and review your own unpaid leave requests.',
  },
  'leave-approval': {
    eyebrow: 'LEAVE MANAGEMENT',
    title: 'Leave Approval',
    description: 'Review and approve employee leave requests across all leave types.',
  },
  payslip: {
    eyebrow: 'PAYROLL',
    title: 'Payslip',
    description: 'View and download employee payslips by pay period.',
  },
  'assign-payslip': {
    eyebrow: 'PAYROLL',
    title: 'Assign Payslip',
    description: 'Upload a monthly payslip and assign it to an employee.',
  },
  'reimbursement-claim': {
    eyebrow: 'PAYROLL',
    title: 'Reimbursement Claim',
    description: 'Submit your own reimbursement claim for an approved business expense.',
  },
  'reimbursement-list': {
    eyebrow: 'PAYROLL',
    title: 'Reimbursement List',
    description: 'Review your own reimbursement submissions.',
  },
  'ot-allowance': {
    eyebrow: 'PAYROLL',
    title: 'OT Allowance',
    description: 'Submit your own overtime claims and review your history.',
  },
  'ot-approval': {
    eyebrow: 'PAYROLL',
    title: 'OT Approval',
    description: 'Review and approve overtime allowance requests.',
  },
  'reimbursement-approval': {
    eyebrow: 'PAYROLL',
    title: 'Reimbursement Approval',
    description: 'Review and approve employee reimbursement claims.',
  },
}
