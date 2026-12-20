import { DataTable } from '../../components/pages/DataTable'
import { MapPin, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { useAttendanceData } from './AttendanceData'
import { pageDefinitions } from '../../config/PageDefinitions'
import { formatAttendanceDate } from '../../data/Attendance'
import type { RemoteAttendanceRequest, RemoteAttendanceSubmission } from '../../data/RemoteAttendance'

export function RemoteAttendancePage() {
  const { data: requests, busy, feedback, save } = useAttendanceData<RemoteAttendanceRequest[]>('/attendance/remote')
  const page = pageDefinitions['remote-attendance']
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const submitRemoteAttendance = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const remoteAttendanceForm = new FormData(form)

    const submission: RemoteAttendanceSubmission = {
      startDate: String(remoteAttendanceForm.get('startDate')),
      endDate: String(remoteAttendanceForm.get('endDate')),
      startTime: String(remoteAttendanceForm.get('startTime')),
      endTime: String(remoteAttendanceForm.get('endTime')),
      remark: String(remoteAttendanceForm.get('remark')).trim(),
    }

    if (!await save('/attendance/remote', 'POST', submission)) return
    form.reset()
    setStartDate('')
    setEndDate('')
  }

  return (
    <main className="page-content">
      <PageHeader eyebrow={page.eyebrow} title={page.title} description={page.description} />
      {feedback}
      <div className="page-columns page-columns-single">
        <PagePanel title="Submit remote attendance" description="Use this request when you need to clock in outside the office area.">
          <form className="form-grid" onSubmit={submitRemoteAttendance}>
            <label className="form-field"><span>Date From</span><input className="form-input" name="startDate" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required /></label>
            <label className="form-field"><span>Date To</span><input className="form-input" name="endDate" type="date" min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} required /></label>
            <label className="form-field"><span>Time From</span><input className="form-input" name="startTime" type="time" required /></label>
            <label className="form-field"><span>Time To</span><input className="form-input" name="endTime" type="time" required /></label>
            <label className="form-field form-field-full"><span>Remark</span><textarea className="form-input form-textarea" name="remark" maxLength={2000} placeholder="Explain why you need to clock in outside the office" required /></label>
            <div className="form-actions form-field-full"><button className="primary-button" type="submit" disabled={busy}><Send size={16} /> Submit remote attendance</button></div>
          </form>
        </PagePanel>

        <PagePanel title="Remote attendance history" description="Review your submitted remote attendance requests and their status.">
          {requests && (requests.length > 0 ? (
            <div className="table-wrapper">
              <DataTable className="data-table remote-attendance-table">
                <thead><tr><th>Date</th><th>Time</th><th>Remark</th><th>Status</th></tr></thead>
                <tbody>{requests.map((request) => <tr key={request.id}><td><strong>{formatAttendanceDate(request.startDate)} to {formatAttendanceDate(request.endDate)}</strong></td><td>{request.startTime} - {request.endTime}</td><td>{request.remark}</td><td><StatusIndicator status={request.status} /></td></tr>)}</tbody>
              </DataTable>
            </div>
          ) : (
            <div className="remote-attendance-empty-state"><MapPin size={18} /><span>No remote attendance requests yet.</span></div>
          ))}
        </PagePanel>
      </div>
    </main>
  )
}
