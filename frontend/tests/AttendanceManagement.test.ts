import assert from 'node:assert/strict'
import { formatAttendanceDay, getWeekStart, isDateInRange } from '../src/data/Attendance.ts'

const attendanceEvents = [
  { date: '2026-12-14', time: '08:00', eventType: 'in' },
  { date: '2026-12-14', time: '12:00', eventType: 'out' },
  { date: '2026-12-14', time: '13:00', eventType: 'in' },
  { date: '2026-12-14', time: '17:00', eventType: 'out' },
]

assert.equal(attendanceEvents.length, 4)
assert.equal(getWeekStart('2026-12-16'), '2026-12-14')
assert.equal(formatAttendanceDay('2026-12-14'), 'Monday')
assert.equal(isDateInRange('2026-12-14', '2026-12-14', '2026-12-14'), true)
assert.equal(isDateInRange('2026-12-13', '2026-12-14', '2026-12-20'), false)
assert.equal(isDateInRange('2027-01-01', '2026-12-31', '2027-01-01'), true)
assert.equal(isDateInRange('2027-01-02', '2026-12-31', '2027-01-01'), false)

console.log('PASS: attendance data helpers')
