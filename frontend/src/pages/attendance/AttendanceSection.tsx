import type { Employee } from '../../types/EmployeeTypes'
import type { AttendancePageKey } from '../../types/PageTypes'
import { AttendanceCorrectionPage } from './AttendanceCorrectionPage'
import { AttendanceRecordPage } from './AttendanceRecordPage'
import { CorrectionApprovalPage } from './CorrectionApprovalPage'
import { MyAttendancePage } from './MyAttendancePage'
import { RemoteAttendanceApprovalPage } from './RemoteAttendanceApprovalPage'
import { RemoteAttendancePage } from './RemoteAttendancePage'

export function AttendanceSection({ page, employee }: { page: AttendancePageKey; employee: Employee }) {
  switch (page) {
    case 'my-attendance':
      return <MyAttendancePage key={employee.id} />
    case 'attendance-record':
      return <AttendanceRecordPage key={employee.id} employee={employee} />
    case 'attendance-correction':
      return <AttendanceCorrectionPage key={employee.id} />
    case 'correction-approval':
      return <CorrectionApprovalPage key={employee.id} />
    case 'remote-attendance':
      return <RemoteAttendancePage key={employee.id} />
    case 'remote-attendance-approval':
      return <RemoteAttendanceApprovalPage key={employee.id} />
  }
}
