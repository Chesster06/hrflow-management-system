export type AttendanceEventType = 'in' | 'out'
export type ReviewDecision = 'approved' | 'rejected'

export type AttendanceRecord = {
  id: string
  employeeId: string
  date: string
  time: string
  eventType: AttendanceEventType
}

export type AttendanceHistory = {
  serverNow: string
  today: string
  startDate: string
  endDate: string
  clockedIn: boolean
  records: AttendanceRecord[]
}

export type AttendanceReportRow = {
  date: string
  clockInTimes: string[]
  clockOutTimes: string[]
  totalWorkingMinutes: number
  overtimeMinutes: number
}

export type AttendanceRequest = {
  id: string
  employee: string
  employeeId: string
  status: 'pending' | ReviewDecision
  createdAt: string
  reviewerId: string | null
  decidedAt: string | null
}

export type CorrectionSubmission = {
  attendanceRecordId: string
  correctedDate: string
  correctedTime: string
  reason: string
  pairedAttendanceRecordId?: string
  pairedCorrectedDate?: string
  pairedCorrectedTime?: string
}

export type AttendanceCorrection = AttendanceRequest & CorrectionSubmission & {
  originalDate: string
  originalTime: string
  originalEventType: AttendanceEventType
  pairedOriginalDate?: string | null
  pairedOriginalTime?: string | null
  pairedOriginalEventType?: AttendanceEventType | null
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric',
})
const dayFormatter = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' })
const malaysiaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' })

export function formatAttendanceDate(dateValue: string): string {
  return dateFormatter.format(new Date(dateValue))
}

export function formatAttendanceDay(dateValue: string): string {
  return dayFormatter.format(new Date(dateValue))
}

export function formatAttendanceDateValue(now: Date): string {
  return malaysiaDate.format(now)
}

export function shiftDate(date: string, days: number) {
  const shiftedDate = new Date(date)
  shiftedDate.setUTCDate(shiftedDate.getUTCDate() + days)
  return shiftedDate.toISOString().slice(0, 10)
}

export function isDateInRange(date: string, startDate: string, endDate: string) {
  return date >= startDate && date <= endDate
}

export function getWeekStart(date: string): string {
  return shiftDate(date, -((new Date(date).getUTCDay() + 6) % 7))
}

export function attendanceReportValues(row: AttendanceReportRow) {
  return [
    formatAttendanceDate(row.date),
    formatAttendanceDay(row.date),
    row.clockInTimes.join(', ') || '-',
    row.clockOutTimes.join(', ') || '-',
    (row.overtimeMinutes / 60).toFixed(2),
    (row.totalWorkingMinutes / 60).toFixed(2),
  ]
}
