import { DataTable } from '../../components/pages/DataTable'
import { attendanceReportValues, type AttendanceReportRow } from '../../data/Attendance'
import type { Employee } from '../../types/EmployeeTypes'

type AttendanceReportTableProps = {
  rows: AttendanceReportRow[]
  employee: Employee
  emptyMessage: string
}

export function AttendanceReportTable({ rows, employee, emptyMessage }: AttendanceReportTableProps) {
  if (!rows.length) return <p className="attendance-empty-state">{emptyMessage}</p>

  return (
    <div className="table-wrapper">
      <DataTable className="data-table attendance-table attendance-report-table">
        <thead>
          <tr><th>Emp ID</th><th>Emp Name</th><th>Department</th><th>Scan Date</th><th>Days</th><th>Clock In</th><th>Clock Out</th><th>Total OT</th><th>Total Working Hour</th></tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.date} data-record-date={row.date}>
              <td><strong>{employee.id}</strong></td>
              <td>{employee.name}</td>
              <td>{employee.department}</td>
              {attendanceReportValues(row).map((value, index) => (
                <td key={index} className={index === 2 || index === 3 ? 'attendance-report-times' : undefined}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  )
}
