import { AttendanceSection } from './attendance/AttendanceSection'
import { RequestSection } from './payroll/RequestSection'
import { PayslipPage } from './payroll/PayslipPage'
import { AssignPayslipPage } from './payroll/AssignPayslipPage'
import { ManagementSection } from './management/ManagementSection'
import { EmployeeProfilePage } from './employee/EmployeeProfilePage'
import { AttendanceReportPage } from './reports/AttendanceReportPage'
import { EmployeeReportPage } from './reports/EmployeeReportPage'
import { LeaveReportPage } from './reports/LeaveReportPage'
import { PayrollReportPage } from './reports/PayrollReportPage'
import { OvertimeReportPage } from './reports/OvertimeReportPage'
import { ReimbursementReportPage } from './reports/ReimbursementReportPage'
import { DashboardPage } from './DashboardPage'
import { HelpAndSupportPage } from './HelpAndSupportPage'
import { SettingsPage } from './SettingsPage'
import type { PageKey } from '../types/PageTypes'
import type { Employee } from '../types/EmployeeTypes'

type PageRouterProps = {
  page: PageKey
  allowedPages: PageKey[]
  onNavigate: (page: PageKey) => void
  employee: Employee
  onEmployeeUpdated: (employee: Employee) => void
  onEmployeeProfileEditStateChange: (isEditing: boolean) => void
  pendingEmployeeProfileNavigation: PageKey | null
  onCancelEmployeeProfileNavigation: () => void
  onCompleteEmployeeProfileNavigation: (page: PageKey) => void
  onSignOut: () => void
}

export function PageRouter(props: PageRouterProps) {
  const { page, employee, allowedPages, onNavigate, onEmployeeUpdated, onSignOut } = props
  switch (page) {
    case 'employee-profile':
      return <EmployeeProfilePage
        employee={employee}
        onEmployeeUpdated={onEmployeeUpdated}
        onEditStateChange={props.onEmployeeProfileEditStateChange}
        pendingNavigationPage={props.pendingEmployeeProfileNavigation}
        onCancelNavigation={props.onCancelEmployeeProfileNavigation}
        onCompleteNavigation={props.onCompleteEmployeeProfileNavigation}
      />
    case 'help-and-support':
      return <HelpAndSupportPage />
    case 'dashboard':
      return <DashboardPage employee={employee} allowedPages={allowedPages} onNavigate={onNavigate} />
    case 'settings':
      return <SettingsPage onSignOut={onSignOut} />
    case 'employee-report':
      return <EmployeeReportPage />
    case 'attendance-report':
      return <AttendanceReportPage />
    case 'leave-report':
      return <LeaveReportPage />
    case 'payroll-report':
      return <PayrollReportPage />
    case 'overtime-report':
      return <OvertimeReportPage />
    case 'reimbursement-report':
      return <ReimbursementReportPage />
    case 'payslip':
      return <PayslipPage />
    case 'assign-payslip':
      return <AssignPayslipPage />
    case 'all-employees':
    case 'all-departments':
    case 'add-employee':
    case 'manage-permissions':
    case 'create-department':
    case 'audit-trail':
      return <ManagementSection key={page} page={page} employee={employee} allowedPages={allowedPages}
        onNavigate={onNavigate} onEmployeeUpdated={onEmployeeUpdated} />
    case 'my-attendance':
    case 'attendance-record':
    case 'remote-attendance':
    case 'remote-attendance-approval':
    case 'attendance-correction':
    case 'correction-approval':
      return <AttendanceSection key={page} page={page} employee={employee} />
    default:
      return <RequestSection key={page} page={page} employee={employee} onNavigate={onNavigate} />
  }
}
