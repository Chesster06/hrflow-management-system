import {
  ArrowRight, CalendarDays, CalendarPlus, CheckCheck, ChevronRight, Clock3, History, LogIn, LogOut,
  MapPin, Receipt, ShieldCheck, UserRound, UsersRound, Wallet, type LucideIcon,
} from 'lucide-react'
import { useResource } from '../api/UseResource'
import { LoadingState } from '../components/pages/LoadingState'
import type { Employee } from '../types/EmployeeTypes'
import type { PageKey } from '../types/PageTypes'
import { formatMalaysiaTimestamp, malaysiaToday } from '../utils/DateFormat'
import './DashboardPage.css'

type DashboardData = {
  today: string
  attendance: { type: 'in' | 'out'; time: string }[]
  pending: { id: string; page: PageKey; message: string }[]
  activity: { id: number; module: string; action: string; createdAt: string }[]
}

type DashboardPageProps = {
  employee: Employee
  allowedPages: PageKey[]
  onNavigate: (page: PageKey) => void
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'Asia/Kuala_Lumpur' })

const quickActions = [
  { page: 'my-attendance', label: 'My attendance', description: 'Clock in or out', icon: Clock3 },
  { page: 'annual-leave', label: 'Apply for leave', description: 'Request annual leave', icon: CalendarPlus },
  { page: 'remote-attendance', label: 'Remote attendance', description: 'Request off-site access', icon: MapPin },
  { page: 'employee-profile', label: 'My profile', description: 'View personal details', icon: UserRound },
] as const

const activityIcons: Record<string, LucideIcon> = {
  Account: ShieldCheck, Attendance: Clock3, Leave: CalendarDays, Management: UsersRound,
  Overtime: Clock3, Payroll: Wallet, Profile: UserRound, Reimbursement: Receipt,
}

function QuickActions({ allowedPages, onNavigate }: Pick<DashboardPageProps, 'allowedPages' | 'onNavigate'>) {
  const actions = quickActions.filter(action => allowedPages.includes(action.page))
  if (!actions.length) return null

  return (
    <section className="dashboard-shortcuts" aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title">Quick actions</h2>
      <div className="dashboard-actions">
        {actions.map(({ page, label, description, icon: Icon }) => (
          <button key={page} type="button" className="dashboard-action" onClick={() => onNavigate(page)}>
            <span className={`dashboard-icon dashboard-icon-${page}`}><Icon size={21} aria-hidden="true" /></span>
            <span>
              <strong>{label}</strong>
              <small>{description}</small>
            </span>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  )
}

function TodayAttendance({ entries, onViewRecord }: {
  entries: DashboardData['attendance']
  onViewRecord?: () => void
}) {
  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-heading">
        <h2>Today's attendance</h2>
        {onViewRecord && (
          <button className="dashboard-link" type="button" onClick={onViewRecord}>
            View record <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      {entries.length ? (
        <ul className="dashboard-rows">
          {entries.map(({ type, time }, index) => {
            const ClockIcon = type === 'in' ? LogIn : LogOut
            return (
              <li key={index} className="dashboard-clock-row">
                <ClockIcon size={17} aria-hidden="true" />
                Clock {type}
                <time dateTime={time}>{time}</time>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="dashboard-empty">
          <span className="dashboard-icon"><Clock3 size={22} aria-hidden="true" /></span>
          No clock entries yet today.
        </div>
      )}
    </section>
  )
}

function PendingReviews({ requests, onNavigate }: {
  requests: DashboardData['pending']
  onNavigate: DashboardPageProps['onNavigate']
}) {
  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-heading"><h2>Pending reviews</h2></div>
      {requests.length ? (
        <ul className="dashboard-rows">
          {requests.map(request => (
            <li key={request.id}>
              <button type="button" className="dashboard-review" onClick={() => onNavigate(request.page)}>
                {request.message} <ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="dashboard-empty">
          <span className="dashboard-icon dashboard-icon-clear"><CheckCheck size={23} aria-hidden="true" /></span>
          No requests waiting for review.
        </div>
      )}
    </section>
  )
}

function RecentActivity({ activity }: Pick<DashboardData, 'activity'>) {
  return (
    <section className="dashboard-panel dashboard-activity">
      <div className="dashboard-panel-heading"><h2>Recent activity</h2></div>
      {activity.length ? (
        <ol className="dashboard-timeline">
          {activity.map(item => {
            const Icon = activityIcons[item.module] ?? History
            return (
              <li key={item.id}>
                <span className="dashboard-icon"><Icon size={17} aria-hidden="true" /></span>
                <div>
                  <strong>{item.action}</strong>
                  <small>{item.module}</small>
                </div>
                <time>{formatMalaysiaTimestamp(item.createdAt)}</time>
              </li>
            )
          })}
        </ol>
      ) : (
        <div className="dashboard-empty">
          <span className="dashboard-icon"><History size={22} aria-hidden="true" /></span>
          No recent activity.
        </div>
      )}
    </section>
  )
}

export function DashboardPage({ onNavigate, employee, allowedPages }: DashboardPageProps) {
  const { data, error, reload } = useResource<DashboardData>('/dashboard')
  const today = data?.today ?? malaysiaToday()
  const canViewRecord = allowedPages.includes('attendance-record')
  const showAttendance = canViewRecord || allowedPages.includes('my-attendance') || Boolean(data?.attendance.length)
  const canReview = allowedPages.some(page => page.endsWith('-approval'))

  return (
    <main className="page-content dashboard-page">
      <header className="dashboard-welcome">
        <div>
          <time dateTime={today}><CalendarDays size={16} aria-hidden="true" />{dateFormatter.format(new Date(today))}</time>
          <h1>Welcome back, {employee.name}</h1>
        </div>
      </header>
      <QuickActions allowedPages={allowedPages} onNavigate={onNavigate} />
      {error ? (
        <div className="dashboard-error" role="alert">
          {error}
          <button className="dashboard-link" type="button" onClick={reload}>Retry</button>
        </div>
      ) : !data ? <LoadingState /> : (
        <div className="dashboard-details">
          {(showAttendance || canReview) && (
            <div className="dashboard-today">
              {showAttendance && <TodayAttendance entries={data.attendance}
                onViewRecord={canViewRecord ? () => onNavigate('attendance-record') : undefined} />}
              {canReview && <PendingReviews requests={data.pending.filter(item => allowedPages.includes(item.page))} onNavigate={onNavigate} />}
            </div>
          )}
          <RecentActivity activity={data.activity} />
        </div>
      )}
    </main>
  )
}
