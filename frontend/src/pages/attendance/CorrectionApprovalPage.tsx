import { formatAttendanceDate, type AttendanceCorrection } from '../../data/Attendance'
import { AttendanceReviewQueue } from './AttendanceReviewQueue'

function originalEvent(request: AttendanceCorrection) {
  if (request.originalEventType === 'in' && request.pairedOriginalEventType === 'out' &&
      request.pairedOriginalDate === request.originalDate && request.pairedOriginalTime) {
    return `${formatAttendanceDate(request.originalDate)} ${request.originalTime.slice(0, 5)} \u2013 ${request.pairedOriginalTime.slice(0, 5)}`
  }
  const primary = `${formatAttendanceDate(request.originalDate)} ${request.originalTime.slice(0, 5)} · ${request.originalEventType === 'in' ? 'Clock In' : 'Clock Out'}`
  if (!request.pairedOriginalDate || !request.pairedOriginalTime || !request.pairedOriginalEventType) return primary
  const paired = `${formatAttendanceDate(request.pairedOriginalDate)} ${request.pairedOriginalTime.slice(0, 5)} · ${request.pairedOriginalEventType === 'in' ? 'Clock In' : 'Clock Out'}`
  return <>{primary}<br />{paired}</>
}

function proposedEvent(request: AttendanceCorrection) {
  if (request.originalEventType === 'in' && request.pairedOriginalEventType === 'out' &&
      request.pairedCorrectedDate === request.correctedDate && request.pairedCorrectedTime) {
    return `${formatAttendanceDate(request.correctedDate)} ${request.correctedTime} \u2013 ${request.pairedCorrectedTime}`
  }
  const primary = `${formatAttendanceDate(request.correctedDate)} ${request.correctedTime}`
  if (!request.pairedCorrectedDate || !request.pairedCorrectedTime) return primary
  return <>{primary}<br />{formatAttendanceDate(request.pairedCorrectedDate)} {request.pairedCorrectedTime}</>
}

export function CorrectionApprovalPage() {
  return (
    <AttendanceReviewQueue<AttendanceCorrection>
      kind="correction"
      headers={['Original Clock In / Clock Out', 'Proposed Clock In / Clock Out', 'Reason']}
      cells={request => <>
        <td>{originalEvent(request)}</td>
        <td>{proposedEvent(request)}</td>
        <td>{request.reason}</td>
      </>}
      details={request => <>
        <div><span>Original Clock In / Clock Out</span><strong>{originalEvent(request)}</strong></div>
        <div><span>Proposed Clock In / Clock Out</span><strong>{proposedEvent(request)}</strong></div>
        <div className="attendance-correction-detail-full"><span>Reason</span><strong>{request.reason}</strong></div>
      </>}
    />
  )
}
