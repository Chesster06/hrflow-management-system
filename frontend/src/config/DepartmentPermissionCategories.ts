import { BriefcaseBusiness, CalendarDays, ClipboardCheck, FileBarChart, UsersRound, type LucideIcon } from 'lucide-react'
import type { PageKey } from '../types/PageTypes'

export type DepartmentPermissionCategory = {
  id: string
  icon: LucideIcon
  name: string
  pages: PageKey[]
}

export const departmentPermissionCategories: DepartmentPermissionCategory[] = [
  {
    id: 'employee',
    icon: UsersRound,
    name: 'Employee',
    pages: ['employee-profile'],
  },
  {
    id: 'attendance',
    icon: ClipboardCheck,
    name: 'Attendance',
    pages: [
      'my-attendance', 'attendance-record', 'attendance-correction', 'correction-approval',
      'remote-attendance', 'remote-attendance-approval',
    ],
  },
  {
    id: 'leave',
    icon: CalendarDays,
    name: 'Leave Management',
    pages: ['annual-leave', 'sick-leave', 'emergency-leave', 'unpaid-leave', 'leave-approval'],
  },
  {
    id: 'payroll',
    icon: BriefcaseBusiness,
    name: 'Payroll',
    pages: ['payslip', 'assign-payslip', 'reimbursement-claim', 'reimbursement-list', 'reimbursement-approval', 'ot-allowance', 'ot-approval'],
  },
  {
    id: 'reports',
    icon: FileBarChart,
    name: 'Reports',
    pages: [
      'employee-report', 'attendance-report', 'leave-report', 'payroll-report',
      'overtime-report', 'reimbursement-report',
    ],
  },
]

export const departmentPermissionPages = departmentPermissionCategories.flatMap(category => category.pages)
