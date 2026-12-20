import { formatAttendanceDate } from '../../data/Attendance'
import type { RemoteAttendanceRequest } from '../../data/RemoteAttendance'
import { AttendanceReviewQueue } from './AttendanceReviewQueue'

export function RemoteAttendanceApprovalPage() {
  return (
    <AttendanceReviewQueue<RemoteAttendanceRequest>
      kind="remote-attendance"
      headers={['Date', 'Time', 'Remark']}
      cells={request => <>
        <td>{formatAttendanceDate(request.startDate)} to {formatAttendanceDate(request.endDate)}</td>
        <td>{request.startTime} - {request.endTime}</td>
        <td>{request.remark}</td>
      </>}
      details={request => <>
        <div><span>Date from</span><strong>{formatAttendanceDate(request.startDate)}</strong></div>
        <div><span>Date to</span><strong>{formatAttendanceDate(request.endDate)}</strong></div>
        <div><span>Time from</span><strong>{request.startTime}</strong></div>
        <div><span>Time to</span><strong>{request.endTime}</strong></div>
        <div className="remote-attendance-detail-full"><span>Remark</span><strong>{request.remark}</strong></div>
      </>}
    />
  )
}
