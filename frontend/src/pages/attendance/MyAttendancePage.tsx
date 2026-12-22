import { Clock3 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { formatAttendanceDate, formatAttendanceDateValue, formatAttendanceDay, type AttendanceHistory } from '../../data/Attendance'
import { useAttendanceData } from './AttendanceData'
import { AttendanceLogTable } from './AttendanceLogTable'
import { Toast } from '../../components/pages/Toast'
import { LoadingState } from '../../components/pages/LoadingState'

const clockFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', second: '2-digit',
})

function AttendanceClock({ history, reload }: { history: AttendanceHistory; reload: () => void }) {
  const [now, setNow] = useState(() => new Date(history.serverNow))
  useEffect(() => {
    const start = performance.now()
    const serverTime = Date.parse(history.serverNow)
    const timer = window.setInterval(() => {
      const currentTime = new Date(serverTime + performance.now() - start)
      setNow(currentTime)
      if (formatAttendanceDateValue(currentTime) !== history.today) {
        window.clearInterval(timer)
        reload()
      }
    }, 1000)
    const onVisible = () => { if (document.visibilityState === 'visible') reload() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [history, reload])
  const date = formatAttendanceDateValue(now)
  return (
    <div className="attendance-live-clock" data-live-attendance-clock data-current-attendance-date={date}>
      <span>Current date and time · Kuala Lumpur</span>
      <strong>{clockFormatter.format(now)}</strong>
      <small>{formatAttendanceDate(date)} · {formatAttendanceDay(date)}</small>
    </div>
  )
}

export function MyAttendancePage() {
  const { data, feedback, busy, loading, save, reload } = useAttendanceData<AttendanceHistory>('/attendance')
  const [clockMessage, setClockMessage] = useState('')
  useEffect(() => {
    if (!clockMessage) return
    const timeout = window.setTimeout(() => setClockMessage(''), 5000)
    return () => window.clearTimeout(timeout)
  }, [clockMessage])
  const clock = (eventType: 'in' | 'out') => {
    setClockMessage('')
    if (eventType === 'out' && !data?.clockedIn) {
      setClockMessage('Please clock in first before clocking out.')
      return
    }
    void save('/attendance/clock', 'POST', { eventType })
  }

  return (
    <main className="page-content attendance-my-page">
      <PageHeader title="My Attendance" description="Clock in or out and review every attendance event from the current week." />
      {feedback}
      {clockMessage && <Toast tone="error" role="alert">{clockMessage}</Toast>}
      {!data && loading && <PagePanel title="Attendance" description="Your clock activity and this week’s records."><LoadingState /></PagePanel>}
      {data && <>
        <PagePanel title="Clock actions" description={`Week of ${formatAttendanceDate(data.startDate)} to ${formatAttendanceDate(data.endDate)}.`}>
          <div className="attendance-clock-panel">
            <AttendanceClock key={data.serverNow} history={data} reload={reload} />
            <div className="attendance-clock-actions">
              <button className="primary-button" type="button" aria-label="Clock In" disabled={busy || data.clockedIn} onClick={() => clock('in')}><Clock3 size={16} /> Clock In</button>
              <button className="primary-button attendance-clock-out-button" type="button" aria-label="Clock Out" disabled={busy} onClick={() => clock('out')}><Clock3 size={16} /> Clock Out</button>
            </div>
          </div>
        </PagePanel>
        <PagePanel title="This week" description="Every clock-in and clock-out event is listed, including multiple sessions on the same day.">
          <AttendanceLogTable records={data.records} tableClassName="attendance-week-table" emptyMessage="No attendance events for this week." />
        </PagePanel>
      </>}
    </main>
  )
}
