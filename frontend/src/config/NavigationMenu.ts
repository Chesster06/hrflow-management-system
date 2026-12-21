import {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CalendarSearch,
  CheckCircle2,
  CircleHelp,
  ClipboardCheck,
  ContactRound,
  Clock3,
  FileBarChart,
  FilePenLine,
  FileUp,
  History,
  KeyRound,
  LayoutDashboard,
  MapPin,
  Receipt,
  Settings,
  Settings2,
  UserPlus,
  UsersRound,
  WalletCards,
} from 'lucide-react'
import type { NavigationItem } from '../types/NavigationTypes'

export const footerMenuItems = [
  { label: 'Settings', icon: Settings, pageKey: 'settings' },
  { label: 'Help and Support', icon: CircleHelp, pageKey: 'help-and-support' },
] satisfies NavigationItem[]

const managementMenuItems: NavigationItem[] = [
  { label: 'All Employees', icon: UsersRound, pageKey: 'all-employees' },
  { label: 'All Departments', icon: Building2, pageKey: 'all-departments' },
  { label: 'Add Employee', icon: UserPlus, pageKey: 'add-employee' },
  { label: 'Manage Permission', icon: KeyRound, pageKey: 'manage-permissions' },
  { label: 'Create Department', icon: Building2, pageKey: 'create-department' },
  { label: 'Audit Trail', icon: History, pageKey: 'audit-trail' },
]
const employeeMenuItems: NavigationItem[] = [
  { label: 'Employee Profile', icon: ContactRound, pageKey: 'employee-profile' },
]

const reportMenuItems: NavigationItem[] = [
  { label: 'Employee Report', icon: UsersRound, pageKey: 'employee-report' },
  { label: 'Attendance Report', icon: ClipboardCheck, pageKey: 'attendance-report' },
  { label: 'Leave Report', icon: CalendarDays, pageKey: 'leave-report' },
  { label: 'Payroll Report', icon: BriefcaseBusiness, pageKey: 'payroll-report' },
  { label: 'Overtime Report', icon: Clock3, pageKey: 'overtime-report' },
  { label: 'Reimbursement Report', icon: WalletCards, pageKey: 'reimbursement-report' },
]

const payrollMenuItems: NavigationItem[] = [
  { label: 'Payslip', icon: Receipt, pageKey: 'payslip' },
  { label: 'Assign Payslip', icon: FileUp, pageKey: 'assign-payslip' },
  { label: 'Reimbursement Claim', icon: WalletCards, pageKey: 'reimbursement-claim' },
  { label: 'Reimbursement List', icon: Receipt, pageKey: 'reimbursement-list' },
  { label: 'Reimbursement Approval', icon: CheckCircle2, pageKey: 'reimbursement-approval' },
  { label: 'OT Appeal', icon: Clock3, pageKey: 'ot-allowance' },
  { label: 'OT Approval', icon: CheckCircle2, pageKey: 'ot-approval' },
]

const leaveMenuItems: NavigationItem[] = [
  { label: 'Annual Leave', icon: CalendarDays, pageKey: 'annual-leave' },
  { label: 'Sick Leave', icon: CalendarDays, pageKey: 'sick-leave' },
  { label: 'Emergency Leave', icon: CalendarDays, pageKey: 'emergency-leave' },
  { label: 'Unpaid Leave', icon: CalendarDays, pageKey: 'unpaid-leave' },
  { label: 'Leave Approval', icon: CheckCircle2, pageKey: 'leave-approval' },
]

const attendanceMenuItems: NavigationItem[] = [
  { label: 'My Attendance', icon: Clock3, pageKey: 'my-attendance' },
  { label: 'Attendance Record', icon: CalendarSearch, pageKey: 'attendance-record' },
  { label: 'Attendance Correction', icon: FilePenLine, pageKey: 'attendance-correction' },
  { label: 'Correction Approval', icon: CheckCircle2, pageKey: 'correction-approval' },
  { label: 'Remote Attendance', icon: MapPin, pageKey: 'remote-attendance' },
  { label: 'Remote Attendance Approval', icon: CheckCircle2, pageKey: 'remote-attendance-approval' },
]

export const mainMenuItems: NavigationItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, pageKey: 'dashboard' },
  { label: 'Employees', icon: UsersRound, expandable: true, children: employeeMenuItems },
  { label: 'Attendance', icon: ClipboardCheck, expandable: true, children: attendanceMenuItems },
  { label: 'Leave management', icon: CalendarDays, expandable: true, children: leaveMenuItems },
  { label: 'Payroll', icon: BriefcaseBusiness, expandable: true, children: payrollMenuItems },
  { label: 'Reports', icon: FileBarChart, expandable: true, children: reportMenuItems },
  { label: 'Management', icon: Settings2, expandable: true, children: managementMenuItems },
]
