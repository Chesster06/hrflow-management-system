import { findNextAttendanceEventType, findPreviousAttendanceEvent, listApprovedOvertimeMinutes } from '../repositories/AttendanceRepository.js'
import { eventsBetween } from './AttendanceService.js'
import type { DateRange } from '../repositories/AttendanceRepository.js'

type DailyAttendance = {
  date: string
  clockInTimes: string[]
  clockOutTimes: string[]
  totalWorkingMinutes: number
  overtimeMinutes: number
}
const dayLength = 86_400_000

// Do calendar arithmetic on Kuala Lumpur wall times independently of the host timezone.
function wallTime(date: string, time: string) {
  return Date.parse(`${date}T${time}Z`)
}
export function attendanceReport(employeeId: string, range: DateRange) {
  const rows = new Map<string, DailyAttendance>()
  function day(date: string) {
    let row = rows.get(date)
    if (!row) {
      row = { date, clockInTimes: [], clockOutTimes: [], totalWorkingMinutes: 0, overtimeMinutes: 0 }
      rows.set(date, row)
    }
    return row
  }

  const firstMidnight = wallTime(range.startDate, '00:00')
  const endExclusive = wallTime(range.endDate, '00:00') + dayLength
  function addInterval(start: number, end: number) {
    let cursor = Math.max(firstMidnight, start)
    const limit = Math.min(endExclusive, end)
    while (cursor < limit) {
      const nextMidnight = (Math.floor(cursor / dayLength) + 1) * dayLength
      const until = Math.min(nextMidnight, limit)
      day(new Date(cursor).toISOString().slice(0, 10)).totalWorkingMinutes += (until - cursor) / 60_000
      cursor = until
    }
  }

  // Include the two boundary events for overnight shifts, without adding scans to the selected period.
  const previous = findPreviousAttendanceEvent(employeeId, range.startDate)
  let open = previous?.event_type === 'in' ? wallTime(previous.work_date, previous.event_time) : null
  for (const event of eventsBetween(employeeId, range)) {
    const row = day(event.date)
    const time = wallTime(event.date, event.time)
    if (event.eventType === 'in') {
      row.clockInTimes.push(event.time.slice(0, 5))
      open = time
    } else {
      row.clockOutTimes.push(event.time.slice(0, 5))
      if (open !== null) addInterval(open, time)
      open = null
    }
  }
  if (open !== null) {
    const next = findNextAttendanceEventType(employeeId, range.endDate)
    if (next === 'out') addInterval(open, endExclusive)
  }

  const overtime = listApprovedOvertimeMinutes(employeeId, range)
  for (const overtimeRecord of overtime) day(overtimeRecord.work_date).overtimeMinutes = overtimeRecord.minutes

  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date))
}
