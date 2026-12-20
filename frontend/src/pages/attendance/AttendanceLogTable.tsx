import { DataTable } from '../../components/pages/DataTable'
import { Pencil } from 'lucide-react'
import { formatAttendanceDate, formatAttendanceDay, type AttendanceRecord } from '../../data/Attendance'

type AttendanceLogTableProps = {
  records: AttendanceRecord[]
  tableClassName: string
  emptyMessage: string
  onCorrect?: (record: AttendanceRecord) => void
}

export function AttendanceLogTable({ records, tableClassName, emptyMessage, onCorrect }: AttendanceLogTableProps) {
  if (records.length === 0) {
    return <p className="attendance-empty-state">{emptyMessage}</p>
  }

  return (
    <div className="table-wrapper">
      <DataTable className={`data-table attendance-table ${tableClassName}`}>
        <thead>
          <tr><th>Date</th><th>Day</th><th>Time</th><th>Event</th>{onCorrect && <th>Action</th>}</tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id} data-record-id={record.id} data-record-date={record.date}>
              <td><strong>{formatAttendanceDate(record.date)}</strong></td>
              <td>{formatAttendanceDay(record.date)}</td>
              <td>{record.time.slice(0, 5)}</td>
              <td><span className={`attendance-event attendance-event-${record.eventType}`}>{record.eventType === 'in' ? 'Clock In' : 'Clock Out'}</span></td>
              {onCorrect && <td><button className="table-action attendance-correction-action" type="button" aria-label={`Correct attendance ${record.id}`} onClick={() => onCorrect(record)}><Pencil size={14} /></button></td>}
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  )
}
