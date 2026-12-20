import { AlertCircle, CheckCircle2, Clock3, Star, XCircle } from 'lucide-react'

export type StatusType = 'active' | 'new' | 'completed' | 'in-progress' | 'aborted' | 'on-hold' | 'pending' | 'approved' | 'rejected' | 'expired' | 'access-revoked'

const statusDefinitions = {
  active: { label: 'Active', icon: CheckCircle2, tone: 'success' },
  new: { label: 'New', icon: Star, tone: 'new' },
  completed: { label: 'Completed', icon: CheckCircle2, tone: 'success' },
  'in-progress': { label: 'In Progress', icon: Clock3, tone: 'progress' },
  aborted: { label: 'Aborted', icon: XCircle, tone: 'aborted' },
  'on-hold': { label: 'On Hold', icon: AlertCircle, tone: 'hold' },
  pending: { label: 'Pending', icon: Clock3, tone: 'progress' },
  approved: { label: 'Approved', icon: CheckCircle2, tone: 'success' },
  rejected: { label: 'Rejected', icon: XCircle, tone: 'aborted' },
  expired: { label: 'Expired', icon: XCircle, tone: 'aborted' },
  'access-revoked': { label: 'Access revoked', icon: XCircle, tone: 'aborted' },
} as const

export function StatusIndicator({ status }: { status: StatusType }) {
  const definition = statusDefinitions[status]
  const Icon = definition.icon

  return (
    <span className={`status-indicator status-indicator-${definition.tone}`}>
      <Icon size={16} strokeWidth={2.2} />
      <span>{definition.label}</span>
    </span>
  )
}
