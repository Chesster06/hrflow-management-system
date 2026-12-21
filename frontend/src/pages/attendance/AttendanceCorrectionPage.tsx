import { DataTable } from '../../components/pages/DataTable'
import { CheckCircle2, ChevronLeft, ChevronRight, Clock3, Eye, Pencil, X, XCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import {
  formatAttendanceDate, formatAttendanceDay, isDateInRange, shiftDate,
  type AttendanceCorrection, type AttendanceHistory, type AttendanceRecord, type CorrectionSubmission,
} from '../../data/Attendance'
import { useAttendanceData } from './AttendanceData'

type AttendanceDay = {
  id: string
  date: string
  clockIn?: AttendanceRecord
  clockOut?: AttendanceRecord
}

function groupAttendanceDays(records: AttendanceRecord[]) {
  const days: AttendanceDay[] = []
  let openClockIn: AttendanceRecord | undefined
  for (const record of records) {
    if (record.eventType === 'in') {
      if (openClockIn) days.push({ id: openClockIn.id, date: openClockIn.date, clockIn: openClockIn })
      openClockIn = record
      continue
    }
    if (openClockIn) {
      days.push({ id: openClockIn.id, date: openClockIn.date, clockIn: openClockIn, clockOut: record })
      openClockIn = undefined
    } else {
      days.push({ id: record.id, date: record.date, clockOut: record })
    }
  }
  if (openClockIn) days.push({ id: openClockIn.id, date: openClockIn.date, clockIn: openClockIn })
  return days
}

function correctionForDay(day: AttendanceDay, corrections?: AttendanceCorrection[]) {
  if (!corrections) return undefined
  const attendanceRecordIds = [day.clockIn?.id, day.clockOut?.id]
    .filter((attendanceRecordId): attendanceRecordId is string => Boolean(attendanceRecordId))
  return corrections.find(correction => attendanceRecordIds.includes(correction.attendanceRecordId)
    || (correction.pairedAttendanceRecordId ? attendanceRecordIds.includes(correction.pairedAttendanceRecordId) : false))
}

export function AttendanceCorrectionPage() {
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null)
  const [pairedRecord, setPairedRecord] = useState<AttendanceRecord | null>(null)
  const [selectedCorrection, setSelectedCorrection] = useState<AttendanceCorrection | null>(null)
  const [correctedDate, setCorrectedDate] = useState('')
  const [correctedTime, setCorrectedTime] = useState('')
  const [correctedOutTime, setCorrectedOutTime] = useState('')
  const [correctionReason, setCorrectionReason] = useState('')
  const [week, setWeek] = useState('')
  const history = useAttendanceData<AttendanceHistory>(
    week ? `/attendance?startDate=${week}&endDate=${shiftDate(week, 6)}` : '/attendance',
  )
  const corrections = useAttendanceData<AttendanceCorrection[]>('/attendance/corrections')
  const period = history.data
  const currentWeek = period && isDateInRange(period.today, period.startDate, period.endDate)
  const busy = history.busy || corrections.busy
  const days = period ? groupAttendanceDays(period.records) : []

  const correctionDateTime = (date: string, time: string) => `${formatAttendanceDate(date)} ${time.slice(0, 5)}`
  const correctionTimestamp = (value: string | null) => value
    ? new Date(value).toLocaleString('en-GB', { timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium', timeStyle: 'short' })
    : '—'

  const stageClass = (stage: 'request' | 'pending' | 'approved', status: AttendanceCorrection['status']) => {
    if (stage === 'request') return 'is-complete'
    if (stage === 'pending') {
      if (status === 'pending') return 'is-current'
      if (status === 'rejected') return 'is-rejected'
      return 'is-complete'
    }
    return status === 'approved' ? 'is-current' : ''
  }

  const openCorrectionForm = (day: AttendanceDay) => {
    if (!day.clockIn || !day.clockOut) return
    corrections.clearError()
    setSelectedRecord(day.clockIn)
    setPairedRecord(day.clockOut)
    setCorrectedDate(day.date)
    setCorrectedTime(day.clockIn.time.slice(0, 5))
    setCorrectedOutTime(day.clockOut.time.slice(0, 5))
    setCorrectionReason('')
  }

  const closeCorrectionForm = () => {
    if (corrections.saving) return
    setSelectedRecord(null)
    setPairedRecord(null)
  }

  const submitCorrection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedRecord || !pairedRecord || !correctionReason.trim()) return
    const submission: CorrectionSubmission = {
      attendanceRecordId: selectedRecord.id,
      correctedDate,
      correctedTime,
      pairedAttendanceRecordId: pairedRecord.id,
      pairedCorrectedDate: correctedDate,
      pairedCorrectedTime: correctedOutTime,
      reason: correctionReason.trim(),
    }
    if (await corrections.save('/attendance/corrections', 'POST', submission)) {
      closeCorrectionForm()
      history.reload()
    }
  }

  return (
    <main className="page-content">
      <PageHeader eyebrow="ATTENDANCE" title="Attendance Correction" description="Request a correction for Clock In and Clock Out together." />
      {history.feedback}
      {!selectedRecord && corrections.feedback}
      {period && <PagePanel
        title={currentWeek ? 'This week' : 'Attendance events'}
        description={`Edit Clock In and Clock Out from ${formatAttendanceDate(period.startDate)} to ${formatAttendanceDate(period.endDate)} and submit them together for approval.`}
        actions={<>
          <button className="outline-button" type="button" aria-label="Previous week" disabled={busy} onClick={() => setWeek(shiftDate(period.startDate, -7))}><ChevronLeft size={16} /></button>
          <button className="outline-button" type="button" aria-label="Next week" disabled={busy || currentWeek} onClick={() => setWeek(shiftDate(period.startDate, 7))}><ChevronRight size={16} /></button>
        </>}
      >
        {days.length === 0 ? <p className="attendance-empty-state">No attendance events for this week.</p> :
          <div className="table-wrapper">
            <DataTable className="data-table attendance-table attendance-correction-table">
              <thead><tr><th>Date</th><th>Day</th><th>Clock In</th><th>Clock Out</th><th>Correction status</th><th>Action</th></tr></thead>
              <tbody>{days.map(day => {
                const latest = correctionForDay(day, corrections.data)
                const complete = Boolean(day.clockIn && day.clockOut)
                return <tr key={day.id} data-record-id={day.id} data-record-date={day.date}>
                  <td><strong>{formatAttendanceDate(day.date)}</strong></td>
                  <td>{formatAttendanceDay(day.date)}</td>
                  <td>{day.clockIn?.time.slice(0, 5) ?? '—'}</td>
                  <td>{day.clockOut?.time.slice(0, 5) ?? '—'}</td>
                  <td>{latest ? <StatusIndicator status={latest.status} /> : corrections.data ? complete ? 'No correction' : 'Both Clock In and Clock Out required' : '—'}</td>
                  <td><button className="table-action attendance-correction-action" type="button"
                    aria-label={latest ? `View correction details ${latest.id}` : complete ? `Correct attendance for ${day.date}` : 'Clock In and Clock Out are required'}
                    disabled={busy || (!latest && !complete)}
                    onClick={() => latest ? setSelectedCorrection(latest) : openCorrectionForm(day)}>
                    {latest ? <Eye size={14} /> : <Pencil size={14} />}
                  </button></td>
                </tr>
              })}</tbody>
            </DataTable>
          </div>}
      </PagePanel>}
      {selectedCorrection && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedCorrection(null)}>
          <section className="modal-card attendance-correction-detail-card" role="dialog" aria-modal="true" aria-labelledby="attendance-correction-detail-title">
            <div className="attendance-correction-form-header">
              <div>
                <span className="eyebrow">CORRECTION DETAILS</span>
                <h2 id="attendance-correction-detail-title">Attendance correction request</h2>
                <p>Review the submitted Clock In and Clock Out correction and its current approval status.</p>
              </div>
              <button className="modal-close" type="button" aria-label="Close correction details" onClick={() => setSelectedCorrection(null)}><X size={18} /></button>
            </div>
            <div className="attendance-correction-status-flow" aria-label="Correction progress">
              <div className={`attendance-correction-status-step ${stageClass('request', selectedCorrection.status)}`}>
                <span className="attendance-correction-status-icon"><CheckCircle2 size={16} /></span>
                <strong>Correction Request</strong>
                <small>Submitted</small>
              </div>
              <div className="attendance-correction-status-line" />
              <div className={`attendance-correction-status-step ${stageClass('pending', selectedCorrection.status)}`}>
                <span className="attendance-correction-status-icon">{selectedCorrection.status === 'rejected' ? <XCircle size={16} /> : <Clock3 size={16} />}</span>
                <strong>Correction Pending</strong>
                <small>{selectedCorrection.status === 'rejected' ? 'Rejected' : selectedCorrection.status === 'pending' ? 'Awaiting review' : 'Reviewed'}</small>
              </div>
              <div className="attendance-correction-status-line" />
              <div className={`attendance-correction-status-step ${stageClass('approved', selectedCorrection.status)}`}>
                <span className="attendance-correction-status-icon"><CheckCircle2 size={16} /></span>
                <strong>Correction Approved</strong>
                <small>{selectedCorrection.status === 'approved' ? 'Completed' : 'Not reached'}</small>
              </div>
            </div>
            <div className="attendance-correction-detail-grid">
              <div><span>Original {selectedCorrection.originalEventType === 'in' ? 'Clock In' : 'Clock Out'}</span><strong>{correctionDateTime(selectedCorrection.originalDate, selectedCorrection.originalTime)}</strong></div>
              <div><span>Proposed {selectedCorrection.originalEventType === 'in' ? 'Clock In' : 'Clock Out'}</span><strong>{correctionDateTime(selectedCorrection.correctedDate, selectedCorrection.correctedTime)}</strong></div>
              <div><span>Original Clock Out</span><strong>{selectedCorrection.pairedOriginalDate ? correctionDateTime(selectedCorrection.pairedOriginalDate, selectedCorrection.pairedOriginalTime ?? '') : '—'}</strong></div>
              <div><span>Proposed Clock Out</span><strong>{selectedCorrection.pairedCorrectedDate ? correctionDateTime(selectedCorrection.pairedCorrectedDate, selectedCorrection.pairedCorrectedTime ?? '') : '—'}</strong></div>
              <div><span>Submitted</span><strong>{correctionTimestamp(selectedCorrection.createdAt)}</strong></div>
              <div><span>Reviewer</span><strong>{selectedCorrection.reviewerId || 'Pending assignment'}</strong></div>
              <div className="attendance-correction-detail-full"><span>Reason</span><strong>{selectedCorrection.reason}</strong></div>
              <div><span>Current status</span><StatusIndicator status={selectedCorrection.status} /></div>
              {selectedCorrection.decidedAt && <div><span>Decision time</span><strong>{correctionTimestamp(selectedCorrection.decidedAt)}</strong></div>}
            </div>
            <div className="modal-actions"><button className="outline-button" type="button" onClick={() => setSelectedCorrection(null)}>Close</button></div>
          </section>
        </div>
      )}
      {selectedRecord && pairedRecord && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => !corrections.saving && event.target === event.currentTarget && closeCorrectionForm()}>
          <section className="modal-card attendance-correction-form-panel" role="dialog" aria-modal="true" aria-labelledby="attendance-correction-form-title">
            <div className="attendance-correction-form-header">
              <div>
                <span className="eyebrow">CORRECTION REQUEST</span>
                <h2 id="attendance-correction-form-title">Correct Clock In and Clock Out</h2>
                <p>Adjust both attendance events in one request and explain the correction.</p>
              </div>
              <button className="modal-close" type="button" aria-label="Close attendance correction form" disabled={corrections.saving} onClick={closeCorrectionForm}>
                <X size={18} />
              </button>
            </div>
            {corrections.feedback}
            <form onSubmit={submitCorrection}>
              <div className="attendance-correction-fields">
                <label className="form-field">
                  <span>Corrected date</span>
                  <input className="form-input" name="correctedDate" type="date" required value={correctedDate} onChange={(event) => { corrections.clearError(); setCorrectedDate(event.target.value) }} />
                </label>
                <label className="form-field">
                  <span>Corrected Clock In</span>
                  <input className="form-input" name="correctedTime" type="time" required value={correctedTime} onChange={(event) => { corrections.clearError(); setCorrectedTime(event.target.value) }} />
                </label>
                <label className="form-field">
                  <span>Corrected Clock Out</span>
                  <input className="form-input" name="pairedCorrectedTime" type="time" required value={correctedOutTime} onChange={(event) => { corrections.clearError(); setCorrectedOutTime(event.target.value) }} />
                </label>
                <label className="form-field attendance-correction-reason">
                  <span>Reason</span>
                  <textarea className="form-input form-textarea" name="correctionReason" maxLength={2000} value={correctionReason} onChange={(event) => { corrections.clearError(); setCorrectionReason(event.target.value) }} placeholder="Explain why these attendance events need correction" required />
                </label>
              </div>
              <div className="form-actions">
                <button className="outline-button" type="button" disabled={corrections.saving} onClick={closeCorrectionForm}>Cancel</button>
                <button className="primary-button" type="submit" aria-label="Submit attendance correction" disabled={busy || !correctionReason.trim()}>Submit correction</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}
