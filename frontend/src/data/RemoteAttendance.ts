import type { AttendanceRequest } from './Attendance'

export type RemoteAttendanceSubmission = {
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  remark: string
}

export type RemoteAttendanceRequest = AttendanceRequest & RemoteAttendanceSubmission
