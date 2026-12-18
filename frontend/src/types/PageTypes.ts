export type ManagementPageKey =
  | 'all-employees'
  | 'all-departments'
  | 'add-employee'
  | 'manage-permissions'
  | 'create-department'
  | 'audit-trail'

export type EmployeePageKey = 'employee-profile'

export type ReportPageKey =
  | 'employee-report'
  | 'attendance-report'
  | 'leave-report'
  | 'payroll-report'
  | 'overtime-report'
  | 'reimbursement-report'

export type LeavePageKey =
  | 'annual-leave'
  | 'sick-leave'
  | 'emergency-leave'
  | 'unpaid-leave'
  | 'leave-approval'

export type PayrollPageKey =
  | 'payslip'
  | 'assign-payslip'
  | 'reimbursement-claim'
  | 'reimbursement-list'
  | 'ot-allowance'
  | 'ot-approval'
  | 'reimbursement-approval'

export type AttendancePageKey =
  | 'my-attendance'
  | 'attendance-record'
  | 'remote-attendance'
  | 'remote-attendance-approval'
  | 'attendance-correction'
  | 'correction-approval'

export type PageKey = 'dashboard' | 'settings' | 'help-and-support' | EmployeePageKey | ManagementPageKey | ReportPageKey | PayrollPageKey | LeavePageKey | AttendancePageKey
