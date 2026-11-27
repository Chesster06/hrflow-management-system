const reviewColumns = `
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reviewer_id TEXT REFERENCES employees(id),
  decided_at TEXT,
  CHECK ((status = 'pending' AND reviewer_id IS NULL AND decided_at IS NULL)
      OR (status <> 'pending' AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL))
`

export const attendanceSchema = `
  CREATE TABLE attendance_events (
    sequence INTEGER PRIMARY KEY,
    id TEXT NOT NULL UNIQUE,
    employee_id TEXT NOT NULL REFERENCES employees(id),
    event_type TEXT NOT NULL CHECK (event_type IN ('in', 'out')),
    work_date TEXT NOT NULL,
    event_time TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (id, employee_id)
  );
  CREATE INDEX attendance_by_employee ON attendance_events(employee_id, sequence);
  CREATE INDEX attendance_by_date ON attendance_events(employee_id, work_date);

  CREATE TABLE attendance_corrections (
    id TEXT PRIMARY KEY NOT NULL,
    employee_id TEXT NOT NULL REFERENCES employees(id),
    attendance_record_id TEXT NOT NULL,
    original_date TEXT NOT NULL,
    original_time TEXT NOT NULL,
    original_event_type TEXT NOT NULL CHECK (original_event_type IN ('in', 'out')),
    corrected_date TEXT NOT NULL,
    corrected_time TEXT NOT NULL,
    paired_attendance_record_id TEXT,
    paired_original_date TEXT,
    paired_original_time TEXT,
    paired_original_event_type TEXT CHECK (paired_original_event_type IS NULL OR paired_original_event_type IN ('in', 'out')),
    paired_corrected_date TEXT,
    paired_corrected_time TEXT,
    reason TEXT NOT NULL,
    ${reviewColumns},
    FOREIGN KEY (attendance_record_id, employee_id) REFERENCES attendance_events(id, employee_id)
  );
  CREATE UNIQUE INDEX pending_attendance_correction ON attendance_corrections(attendance_record_id)
    WHERE status = 'pending';
  CREATE INDEX corrections_by_employee ON attendance_corrections(employee_id, created_at);

  CREATE TABLE remote_attendance_requests (
    id TEXT PRIMARY KEY NOT NULL,
    employee_id TEXT NOT NULL REFERENCES employees(id),
    start_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_date TEXT NOT NULL,
    end_time TEXT NOT NULL,
    remark TEXT NOT NULL,
    ${reviewColumns},
    CHECK (start_date < end_date OR (start_date = end_date AND start_time < end_time))
  );
  CREATE UNIQUE INDEX active_remote_period ON remote_attendance_requests(employee_id, start_date, start_time, end_date, end_time)
    WHERE status <> 'rejected';
  CREATE INDEX remote_by_employee ON remote_attendance_requests(employee_id, created_at);
`
