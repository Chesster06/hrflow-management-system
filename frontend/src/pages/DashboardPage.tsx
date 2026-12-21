import { useState, type FormEvent } from 'react'
import { api } from '../api/Api'
import { useResource } from '../api/UseResource'
import type { Employee } from '../types/EmployeeTypes'
import { ArrowRight, Bell, CalendarDays, Clock3, Megaphone, MapPin, Send, UserRound } from 'lucide-react'
import { PageHeader } from '../components/pages/PageLayout'
import type { PageKey } from '../types/PageTypes'
import { formatMalaysiaTimestamp } from '../utils/DateFormat'

type DashboardData = {
  attendance: { type: 'in' | 'out'; time: string }[]
  pending: { id: string; page: PageKey; message: string }[]
  announcements: { id: string; message: string; createdAt: string }[]
  activity: { id: number; module: string; action: string; createdAt: string }[]
}

type DashboardPageProps = {
  employee: Employee
  allowedPages: PageKey[]
  onNavigate: (page: PageKey) => void
}

type DashboardQuickAction = {
  label: string
  description: string
  icon: typeof Clock3
  page: PageKey
}

const dashboardQuickActions: DashboardQuickAction[] = [
  { label: 'My attendance', description: 'Clock in or clock out', icon: Clock3, page: 'my-attendance' },
  { label: 'Apply leave', description: 'Submit a leave request', icon: CalendarDays, page: 'annual-leave' },
  { label: 'Remote attendance', description: 'Request outside office access', icon: MapPin, page: 'remote-attendance' },
  { label: 'Employee profile', description: 'View your employee details', icon: UserRound, page: 'employee-profile' },
]

export function DashboardPage({ onNavigate, employee, allowedPages }: DashboardPageProps) {
  const { data, error, reload } = useResource<DashboardData>('/dashboard')
  const [announcementError, setAnnouncementError] = useState('')
  const [saving, setSaving] = useState(false)

  async function postAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setSaving(true)
    setAnnouncementError('')
    try {
      await api('/announcements', 'POST', { message: new FormData(form).get('message') })
      form.reset()
      reload()
    } catch (error) {
      setAnnouncementError(error instanceof Error ? error.message : 'Failed to post announcement.')
    } finally {
      setSaving(false)
    }
  }

  async function removeAnnouncement(announcementId: string) {
    if (!window.confirm('Remove this announcement?')) return
    setAnnouncementError('')
    try {
      await api('/announcements/' + announcementId, 'DELETE')
      reload()
    } catch (error) {
      setAnnouncementError(error instanceof Error ? error.message : 'Failed to remove announcement.')
    }
  }

  return (
    <main className="page-content dashboard-page">
      <PageHeader eyebrow="OVERVIEW" title="Dashboard" description="Your HR workspace for daily work and employee self-service." />

      <section className="dashboard-welcome-panel">
        <div>
          <span className="dashboard-panel-eyebrow">MY WORKSPACE</span>
          <h2>Welcome, {employee.name}</h2>
          <p>Manage attendance, requests, and employee tasks from one place.</p>
        </div>
      </section>

      <div className="dashboard-home-grid">
        <section className="dashboard-panel dashboard-quick-actions-panel">
          <div className="dashboard-panel-heading"><div><h2>Quick actions</h2><p>Common tasks and shortcuts.</p></div><Send size={18} /></div>
          <div className="dashboard-quick-actions">{dashboardQuickActions.filter(action => allowedPages.includes(action.page)).map((action) => { const ActionIcon = action.icon; return <button className="dashboard-quick-action" key={action.page} type="button" onClick={() => onNavigate(action.page)}><span className="dashboard-action-icon"><ActionIcon size={17} /></span><span><strong>{action.label}</strong><small>{action.description}</small></span><ArrowRight size={15} /></button> })}</div>
        </section>

        {!data ? <div role="status" className="dashboard-panel dashboard-empty-state">{error || 'Loading…'}</div> : <>
        <section className="dashboard-panel dashboard-attendance-panel">
          <div className="dashboard-panel-heading"><div><h2>Today&apos;s attendance</h2><p>Your clock activity for today.</p></div><Clock3 size={18} /></div>
          <div className={`dashboard-empty-state${data.attendance.length ? ' dashboard-has-content' : ''}`}>
            {data.attendance.length ? data.attendance.slice(0, 5).map((entry, index) => (
              <strong key={index}>Clock {entry.type} · {entry.time}</strong>
            )) : <strong>No attendance activity recorded today.</strong>}
          </div>
          {allowedPages.includes('attendance-record') && <button className="dashboard-text-button" type="button" onClick={() => onNavigate('attendance-record')}>View attendance record <ArrowRight size={14} /></button>}
        </section>

        <section className="dashboard-panel dashboard-approval-panel">
          <div className="dashboard-panel-heading"><div><h2>Items requiring attention</h2><p>Requests waiting for review.</p></div><Bell size={18} /></div>
          {data.pending.length ? <div className="dashboard-empty-state dashboard-has-content">
            {data.pending.slice(0, 5).map(item => (
              <button type="button" className="dashboard-text-button" key={item.id} onClick={() => onNavigate(item.page)}>
                {item.message} <ArrowRight size={14} />
              </button>
            ))}
          </div> : <div className="dashboard-empty-state"><strong>No requests require attention.</strong></div>}
        </section>

        <section className="dashboard-panel dashboard-announcement-panel">
          <div className="dashboard-panel-heading"><div><h2>Announcements</h2><p>Latest updates from HR.</p></div><Megaphone size={18} /></div>
          <div className={`dashboard-empty-state${data.announcements.length ? ' dashboard-has-content' : ''}`}>
            {data.announcements.length ? data.announcements.slice(0, 5).map(item => (
              <div key={item.id} className="break-words">
                <strong>{item.message}</strong>
                <div><small>{formatMalaysiaTimestamp(item.createdAt)}</small>
                  {employee.role === 'admin' && <button type="button" className="ml-3 text-red-700" onClick={() => removeAnnouncement(item.id)}>Remove</button>}
                </div>
              </div>
            )) : <strong>No announcements available.</strong>}
            {employee.role === 'admin' && <form className="mt-2 flex items-center gap-2" onSubmit={postAnnouncement}>
              <input className="form-input min-w-0" aria-label="Announcement" placeholder="Message for all employees" name="message" maxLength={500} required />
              <button className="primary-button" disabled={saving}>Post</button>
            </form>}
            {announcementError && <p role="alert">{announcementError}</p>}
          </div>
        </section>

        <section className="dashboard-panel dashboard-activity-panel">
          <div className="dashboard-panel-heading"><div><h2>Recent activity</h2><p>Your latest HR actions.</p></div><Clock3 size={18} /></div>
          <div className={`dashboard-empty-state${data.activity.length ? ' dashboard-has-content' : ''}`}>
            {data.activity.length ? data.activity.slice(0, 5).map(item => (
              <div key={item.id}><strong>{item.action} · {item.module}</strong> <small>{formatMalaysiaTimestamp(item.createdAt)}</small></div>
            )) : <strong>No recent activity.</strong>}
          </div>
        </section>
        </>}
      </div>
    </main>
  )
}
