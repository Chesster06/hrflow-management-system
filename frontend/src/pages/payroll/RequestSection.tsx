import type { Employee } from '../../types/EmployeeTypes'
import type { LeavePageKey, PageKey, PayrollPageKey } from '../../types/PageTypes'
import { LeaveApprovalPage } from '../leave/LeaveApprovalPage'
import { LeaveRequestPage } from '../leave/LeaveRequestPage'
import { OTAllowancePage } from './OTAllowancePage'
import { OTApprovalPage } from './OTApprovalPage'
import { ReimbursementApprovalPage } from './ReimbursementApprovalPage'
import { ReimbursementClaimPage } from './ReimbursementClaimPage'
import { ReimbursementListPage } from './ReimbursementListPage'

type RequestSectionProps = {
  page: LeavePageKey | Exclude<PayrollPageKey, 'payslip' | 'assign-payslip'>
  employee: Employee
  onNavigate: (page: PageKey) => void
}

export function RequestSection(props: RequestSectionProps) {
  return <RequestPage key={props.employee.id + ':' + props.page} {...props} />
}

function RequestPage({ page, employee, onNavigate }: RequestSectionProps) {
  switch (page) {
    case 'leave-approval':
      return <LeaveApprovalPage employeeId={employee.id} />
    case 'reimbursement-claim':
      return <ReimbursementClaimPage onSubmitted={() => onNavigate('reimbursement-list')} />
    case 'reimbursement-list':
      return <ReimbursementListPage />
    case 'reimbursement-approval':
      return <ReimbursementApprovalPage employeeId={employee.id} />
    case 'ot-allowance':
      return <OTAllowancePage />
    case 'ot-approval':
      return <OTApprovalPage employeeId={employee.id} />
    default:
      return <LeaveRequestPage leaveType={page} />
  }
}
