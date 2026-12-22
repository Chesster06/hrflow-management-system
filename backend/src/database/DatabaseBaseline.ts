export const databaseBaseline = `
CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY NOT NULL,
    message TEXT NOT NULL,
    author_id TEXT NOT NULL REFERENCES employees(id),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE IF NOT EXISTS "attendance_corrections" (
        id TEXT PRIMARY KEY NOT NULL,
        employee_id TEXT NOT NULL REFERENCES employees(id),
        attendance_record_id TEXT NOT NULL,
        original_date TEXT NOT NULL,
        original_time TEXT NOT NULL,
        original_event_type TEXT NOT NULL CHECK (original_event_type IN ('in', 'out')),
        corrected_date TEXT NOT NULL,
        corrected_time TEXT NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        reviewer_id TEXT REFERENCES employees(id),
        decided_at TEXT, paired_attendance_record_id TEXT, paired_original_date TEXT, paired_original_time TEXT, paired_original_event_type TEXT, paired_corrected_date TEXT, paired_corrected_time TEXT,
        CHECK ((status = 'pending' AND reviewer_id IS NULL AND decided_at IS NULL)
            OR (status <> 'pending' AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL)),
        FOREIGN KEY (attendance_record_id, employee_id) REFERENCES attendance_events(id, employee_id)
      );

CREATE TABLE IF NOT EXISTS attendance_events (
    sequence INTEGER PRIMARY KEY,
    id TEXT NOT NULL UNIQUE,
    employee_id TEXT NOT NULL REFERENCES employees(id),
    event_type TEXT NOT NULL CHECK (event_type IN ('in', 'out')),
    work_date TEXT NOT NULL,
    event_time TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (id, employee_id)
  );

CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY,
    employee_id TEXT NOT NULL REFERENCES employees(id),
    action TEXT NOT NULL,
    module TEXT NOT NULL,
    target_id TEXT NOT NULL,
    ip TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

CREATE TABLE IF NOT EXISTS auth_attempts (
    key TEXT PRIMARY KEY NOT NULL,
    attempts INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

CREATE TABLE IF NOT EXISTS department_permissions (
    department_id TEXT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    page TEXT NOT NULL,
    PRIMARY KEY (department_id, page)
  );

CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY NOT NULL,
    code TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    head_id TEXT REFERENCES employees(id),
    description TEXT NOT NULL DEFAULT ''
  );

CREATE TABLE IF NOT EXISTS "employees" (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_hash TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      nationality TEXT NOT NULL DEFAULT '',
      department_id TEXT REFERENCES departments(id),
      position TEXT NOT NULL DEFAULT '',
      employment_type TEXT NOT NULL DEFAULT 'Permanent' CHECK (employment_type IN ('Permanent','Contract','Intern')),
      start_date TEXT NOT NULL DEFAULT '',
      end_date TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('admin','employee')),
      disabled INTEGER NOT NULL DEFAULT 0 CHECK (disabled IN (0,1)),
      work_location TEXT NOT NULL DEFAULT '',
      work_schedule TEXT NOT NULL DEFAULT '',
      manager_id TEXT REFERENCES employees(id),
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CHECK (end_date = '' OR start_date <= end_date),
      CHECK (role = 'admin' OR department_id IS NOT NULL)
    );

CREATE TABLE IF NOT EXISTS "leave_requests" (
        id TEXT PRIMARY KEY NOT NULL,
        employee_id TEXT NOT NULL REFERENCES employees(id),
        created_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
        reviewer_id TEXT REFERENCES employees(id),
        decided_at TEXT CHECK(
          (status = 'pending' AND reviewer_id IS NULL AND decided_at IS NULL)
          OR (status <> 'pending' AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL)
        ),
        leave_type TEXT NOT NULL CHECK(leave_type IN ('annual-leave', 'sick-leave', 'emergency-leave', 'unpaid-leave')),
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL CHECK(end_date >= start_date),
        days INTEGER NOT NULL CHECK(days > 0),
        reason TEXT NOT NULL
      );

CREATE TABLE IF NOT EXISTS "overtime_requests" (
        id TEXT PRIMARY KEY NOT NULL,
        employee_id TEXT NOT NULL REFERENCES employees(id),
        created_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
        reviewer_id TEXT REFERENCES employees(id),
        decided_at TEXT CHECK(
          (status = 'pending' AND reviewer_id IS NULL AND decided_at IS NULL)
          OR (status <> 'pending' AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL)
        ),
        work_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL CHECK(end_time > start_time),
        minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 1439),
        reason TEXT NOT NULL
      );

CREATE TABLE IF NOT EXISTS "payslips" (
        id TEXT PRIMARY KEY NOT NULL,
        employee_id TEXT NOT NULL REFERENCES employees(id),
        department_id TEXT NOT NULL REFERENCES departments(id),
        period TEXT NOT NULL,
        gross_sen INTEGER NOT NULL CHECK(gross_sen >= 0),
        deductions_sen INTEGER NOT NULL CHECK(deductions_sen BETWEEN 0 AND gross_sen),
        content BLOB NOT NULL CHECK(length(content) > 0),
        published_by TEXT NOT NULL REFERENCES employees(id),
        published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (employee_id, period)
      );

CREATE TABLE IF NOT EXISTS "reimbursement_claims" (
        id TEXT PRIMARY KEY NOT NULL,
        employee_id TEXT NOT NULL REFERENCES employees(id),
        created_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
        reviewer_id TEXT REFERENCES employees(id),
        decided_at TEXT CHECK(
          (status = 'pending' AND reviewer_id IS NULL AND decided_at IS NULL)
          OR (status <> 'pending' AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL)
        ),
        claim_type TEXT NOT NULL,
        expense_date TEXT NOT NULL,
        amount_sen INTEGER NOT NULL CHECK(typeof(amount_sen) = 'integer' AND amount_sen > 0),
        description TEXT NOT NULL
      );

CREATE TABLE IF NOT EXISTS "remote_attendance_requests" (
        id TEXT PRIMARY KEY NOT NULL,
        employee_id TEXT NOT NULL REFERENCES employees(id),
        start_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_date TEXT NOT NULL,
        end_time TEXT NOT NULL,
        remark TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        reviewer_id TEXT REFERENCES employees(id),
        decided_at TEXT,
        CHECK ((status = 'pending' AND reviewer_id IS NULL AND decided_at IS NULL)
            OR (status <> 'pending' AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL)),
        CHECK (start_date < end_date OR (start_date = end_date AND start_time < end_time))
      );

CREATE TABLE IF NOT EXISTS request_attachments (
    id TEXT PRIMARY KEY NOT NULL,
    leave_id TEXT REFERENCES leave_requests(id) ON DELETE CASCADE,
    claim_id TEXT REFERENCES reimbursement_claims(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    mime_type TEXT NOT NULL CHECK(mime_type IN ('application/pdf', 'image/png', 'image/jpeg')),
    content BLOB NOT NULL CHECK(length(content) BETWEEN 1 AND 5242880),
    CHECK((leave_id IS NULL) <> (claim_id IS NULL))
  );

CREATE TABLE IF NOT EXISTS sessions (
    id TEXT NOT NULL PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    employee_id TEXT NOT NULL REFERENCES employees(id),
    user_agent TEXT NOT NULL,
    ip TEXT NOT NULL,
    last_seen INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

CREATE TABLE IF NOT EXISTS system_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

CREATE UNIQUE INDEX IF NOT EXISTS active_remote_period ON remote_attendance_requests(employee_id, start_date, start_time, end_date, end_time)
        WHERE status <> 'rejected';

CREATE INDEX IF NOT EXISTS announcements_by_author ON announcements(author_id, created_at);

CREATE INDEX IF NOT EXISTS announcements_by_date ON announcements(created_at);

CREATE INDEX IF NOT EXISTS attempts_by_expiry ON auth_attempts(expires_at);

CREATE INDEX IF NOT EXISTS attendance_by_date ON attendance_events(employee_id, work_date);

CREATE INDEX IF NOT EXISTS attendance_by_employee ON attendance_events(employee_id, sequence);

CREATE INDEX IF NOT EXISTS audit_by_created_at ON audit_log(created_at, id);

CREATE INDEX IF NOT EXISTS audit_by_employee ON audit_log(employee_id, id);

CREATE INDEX IF NOT EXISTS audit_by_module_id ON audit_log(module, id);

CREATE INDEX IF NOT EXISTS claims_by_employee ON reimbursement_claims(employee_id, expense_date);

CREATE INDEX IF NOT EXISTS corrections_by_employee ON attendance_corrections(employee_id, created_at);

CREATE INDEX IF NOT EXISTS department_permissions_by_page ON department_permissions(page);

CREATE INDEX IF NOT EXISTS employees_by_department ON employees(department_id);

CREATE INDEX IF NOT EXISTS employees_by_name ON employees(name COLLATE NOCASE, id);

CREATE INDEX IF NOT EXISTS files_by_claim ON request_attachments(claim_id);

CREATE INDEX IF NOT EXISTS files_by_leave ON request_attachments(leave_id);

CREATE INDEX IF NOT EXISTS leave_by_employee ON leave_requests(employee_id, start_date, end_date);

CREATE INDEX IF NOT EXISTS overtime_by_employee ON overtime_requests(employee_id, work_date, status);

CREATE INDEX IF NOT EXISTS payslips_by_period ON payslips(period,department_id);

CREATE UNIQUE INDEX IF NOT EXISTS pending_attendance_correction ON attendance_corrections(attendance_record_id)
        WHERE status = 'pending';

CREATE UNIQUE INDEX IF NOT EXISTS pending_attendance_correction_pair ON attendance_corrections(paired_attendance_record_id)
        WHERE status = 'pending' AND paired_attendance_record_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS remote_by_employee ON remote_attendance_requests(employee_id, created_at);

CREATE INDEX IF NOT EXISTS sessions_by_employee ON sessions(employee_id, expires_at);

CREATE INDEX IF NOT EXISTS sessions_by_expiry ON sessions(expires_at);
`
