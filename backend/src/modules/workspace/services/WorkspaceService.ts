import { hasPermission, localDate, type AuthenticatedUser } from '../../../shared/Access.js'
import {
  listRecentPayslipNotifications, listSettledRequestNotifications, readDashboardSnapshot, readPendingQueueCount,
  type Notification, type RequestQueue,
} from '../repositories/WorkspaceRepository.js'

const requestQueues: RequestQueue[] = [
  { table: 'attendance_corrections', label: 'Attendance correction', page: 'correction-approval', ownPage: 'attendance-correction' },
  { table: 'remote_attendance_requests', label: 'Remote attendance', page: 'remote-attendance-approval', ownPage: 'remote-attendance' },
  { table: 'leave_requests', label: 'Leave', page: 'leave-approval', ownPage: 'annual-leave' },
  { table: 'reimbursement_claims', label: 'Reimbursement', page: 'reimbursement-approval', ownPage: 'reimbursement-list' },
  { table: 'overtime_requests', label: 'Overtime', page: 'ot-approval', ownPage: 'ot-allowance' },
]

function pendingReviews(currentUser: AuthenticatedUser): Notification[] {
  return requestQueues.filter(queue => hasPermission(currentUser, queue.page)).flatMap(queue => {
    const pending = readPendingQueueCount(queue)
    if (!pending.total) return []
    return [{ id: queue.page, message: queue.label + ' awaiting review (' + pending.total + ')',
      page: queue.page, createdAt: pending.latest }]
  })
}

export function getNotifications(currentUser: AuthenticatedUser) {
  const settledRequests = listSettledRequestNotifications(currentUser.id, requestQueues)
  const payslips = listRecentPayslipNotifications(currentUser.id)
  const recent = settledRequests.concat(payslips)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt)).slice(0, 8)
  return [...pendingReviews(currentUser), ...recent]
}

export function getDashboard(currentUser: AuthenticatedUser) {
  const today = localDate()
  return { today, ...readDashboardSnapshot(currentUser.id, today), pending: pendingReviews(currentUser) }
}
