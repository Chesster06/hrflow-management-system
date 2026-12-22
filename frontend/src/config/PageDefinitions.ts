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
  title: string
  description: string
}

export const pageDefinitions: Record<PageKey, PageDefinition> = {
  'employee-profile': {
    title: 'Employee Profile',
    description: 'View your personal and employment information.',
  },
  dashboard: {
    title: 'Dashboard',
    description: 'Welcome back. Here’s your workspace at a glance.',
  },
  settings: {
    title: 'Settings',
    description: 'Manage password, sign-in protection and active sessions for your HRFlow account.',
  },
  'help-and-support': {
    title: 'Help and Support',
    description: 'Find quick answers and helpful guides for using HRFlow.',
  },
  'all-employees': {
    title: 'All Employees',
    description: 'View and manage all employee profiles in the organization.',
  },
  'all-departments': {
    title: 'All Departments',
    description: 'View and manage all departments in the organization.',
  },
  'add-employee': {
    title: 'Add Employee',
    description: 'Create a new employee profile and assign their work details.',
  },
  'manage-permissions': {
    title: 'Manage Permission',
    description: 'Choose which sidebar pages each department can access.',
  },
  'create-department': {
    title: 'Create Department',
    description: 'Organize employees into clear departments and teams.',
  },
  'audit-trail': {
    title: 'Audit Trail',
    description: 'Review system activity and administrative changes.',
  },
  'employee-report': {
    title: 'Employee Report',
    description: 'Review employee headcount, status and department summaries.',
  },
  'attendance-report': {
    title: 'Attendance Report',
    description: 'Review attendance summaries across departments and periods.',
  },
  'my-attendance': {
    title: 'My Attendance',
    description: 'Clock in or out and review every attendance event from the current week.',
  },
  'attendance-record': {
    title: 'Attendance Record',
    description: 'View and print the attendance summary report.',
  },
  'remote-attendance': {
    title: 'Remote Attendance',
    description: 'Request attendance access when working outside the office.',
  },
  'remote-attendance-approval': {
    title: 'Remote Attendance Approval',
    description: 'Review and approve remote attendance requests from employees.',
  },
  'attendance-correction': {
    title: 'Attendance Correction',
    description: 'Request a correction when an attendance event needs to be updated.',
  },
  'correction-approval': {
    title: 'Correction Approval',
    description: 'Review attendance correction requests from all employees.',
  },
  'leave-report': {
    title: 'Leave Report',
    description: 'Review leave usage and approval summaries.',
  },
  'payroll-report': {
    title: 'Payroll Report',
    description: 'Review payroll totals and processing summaries.',
  },
  'overtime-report': {
    title: 'Overtime Report',
    description: 'Review overtime requests, approvals and paid hours by department.',
  },
  'reimbursement-report': {
    title: 'Reimbursement Report',
    description: 'Review reimbursement claims, approval status and approved expenses.',
  },
  'annual-leave': {
    title: 'Annual Leave',
    description: 'Submit and review your own annual leave requests.',
  },
  'sick-leave': {
    title: 'Sick Leave',
    description: 'Submit and review your own sick leave requests.',
  },
  'emergency-leave': {
    title: 'Emergency Leave',
    description: 'Submit and review your own emergency leave requests.',
  },
  'unpaid-leave': {
    title: 'Unpaid Leave',
    description: 'Submit and review your own unpaid leave requests.',
  },
  'leave-approval': {
    title: 'Leave Approval',
    description: 'Review and approve employee leave requests across all leave types.',
  },
  payslip: {
    title: 'Payslip',
    description: 'View and download your payslips by pay period.',
  },
  'assign-payslip': {
    title: 'Assign Payslip',
    description: 'Upload a monthly payslip and assign it to an employee.',
  },
  'reimbursement-claim': {
    title: 'Reimbursement Claim',
    description: 'Submit your own reimbursement claim for an approved business expense.',
  },
  'reimbursement-list': {
    title: 'Reimbursement List',
    description: 'Review your own reimbursement submissions.',
  },
  'ot-allowance': {
    title: 'OT Appeal',
    description: 'Submit your own overtime claims and review your history.',
  },
  'ot-approval': {
    title: 'OT Approval',
    description: 'Review and approve overtime requests.',
  },
  'reimbursement-approval': {
    title: 'Reimbursement Approval',
    description: 'Review and approve employee reimbursement claims.',
  },
}
