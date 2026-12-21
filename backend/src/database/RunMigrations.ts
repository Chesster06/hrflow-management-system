import { workspaceSchema } from './WorkspaceSchema.js'
import { attendanceSchema } from './AttendanceSchema.js'
import { requestSchema } from './RequestSchema.js'
import { accountSchema } from './AccountSchema.js'
import { departmentPermissionSchema } from './DepartmentPermissionSchema.js'
import { database } from './Database.js'

type Migration = { version: string; sql: string; disableForeignKeys?: boolean }

const migrations: Migration[] = [
  {
    version: '001_initial_system_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS system_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `,
  },
  { version: '002_accounts', sql: accountSchema },
  { version: '003_requests', sql: requestSchema },
  { version: '004_attendance', sql: attendanceSchema },
  { version: '005_workspace', sql: workspaceSchema },
  { version: '006_department_permissions', sql: departmentPermissionSchema },
  { version: '007_remove_employee_permissions', sql: 'DROP TABLE IF EXISTS permissions;' },
  {
    version: '008_unlimited_payslip_files',
    sql: `
      CREATE TABLE payslips_new (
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
      INSERT INTO payslips_new SELECT * FROM payslips;
      DROP TABLE payslips;
      ALTER TABLE payslips_new RENAME TO payslips;
      CREATE INDEX payslips_by_period ON payslips(period,department_id);
    `,
  },
  {
    version: '009_allow_correction_self_approval',
    sql: `
      CREATE TABLE attendance_corrections_new (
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
        decided_at TEXT,
        CHECK ((status = 'pending' AND reviewer_id IS NULL AND decided_at IS NULL)
            OR (status <> 'pending' AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL)),
        FOREIGN KEY (attendance_record_id, employee_id) REFERENCES attendance_events(id, employee_id)
      );
      INSERT INTO attendance_corrections_new
        SELECT id, employee_id, attendance_record_id, original_date, original_time, original_event_type,
          corrected_date, corrected_time, reason, status, created_at, reviewer_id, decided_at
        FROM attendance_corrections;
      DROP TABLE attendance_corrections;
      ALTER TABLE attendance_corrections_new RENAME TO attendance_corrections;
      CREATE UNIQUE INDEX pending_attendance_correction ON attendance_corrections(attendance_record_id)
        WHERE status = 'pending';
      CREATE INDEX corrections_by_employee ON attendance_corrections(employee_id, created_at);
    `,
  },
  {
    version: '010_allow_remote_self_approval',
    sql: `
      CREATE TABLE remote_attendance_requests_new (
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
      INSERT INTO remote_attendance_requests_new
        SELECT id, employee_id, start_date, start_time, end_date, end_time, remark,
          status, created_at, reviewer_id, decided_at
        FROM remote_attendance_requests;
      DROP TABLE remote_attendance_requests;
      ALTER TABLE remote_attendance_requests_new RENAME TO remote_attendance_requests;
      CREATE UNIQUE INDEX active_remote_period ON remote_attendance_requests(employee_id, start_date, start_time, end_date, end_time)
        WHERE status <> 'rejected';
      CREATE INDEX remote_by_employee ON remote_attendance_requests(employee_id, created_at);
    `,
  },
  {
    version: '011_pair_attendance_corrections',
    sql: `
      ALTER TABLE attendance_corrections ADD COLUMN paired_attendance_record_id TEXT;
      ALTER TABLE attendance_corrections ADD COLUMN paired_original_date TEXT;
      ALTER TABLE attendance_corrections ADD COLUMN paired_original_time TEXT;
      ALTER TABLE attendance_corrections ADD COLUMN paired_original_event_type TEXT;
      ALTER TABLE attendance_corrections ADD COLUMN paired_corrected_date TEXT;
      ALTER TABLE attendance_corrections ADD COLUMN paired_corrected_time TEXT;
      CREATE UNIQUE INDEX pending_attendance_correction_pair ON attendance_corrections(paired_attendance_record_id)
        WHERE status = 'pending' AND paired_attendance_record_id IS NOT NULL;
    `,
  },
  {
    version: '012_leave_self_review',
    sql: `
      -- Preserve leave files across the ON DELETE CASCADE when replacing the parent.
      CREATE TEMP TABLE saved_leave_files AS
        SELECT * FROM request_attachments WHERE leave_id IS NOT NULL;
      CREATE TABLE leave_requests_new (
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
      INSERT INTO leave_requests_new SELECT * FROM leave_requests;
      DROP TABLE leave_requests;
      ALTER TABLE leave_requests_new RENAME TO leave_requests;
      CREATE INDEX leave_by_employee ON leave_requests(employee_id, start_date, end_date);
      INSERT INTO request_attachments SELECT * FROM saved_leave_files;
      DROP TABLE saved_leave_files;
    `,
  },
  {
    version: '013_reimbursement_self_review',
    sql: `
      -- Preserve claim files while removing the old self-review restriction.
      CREATE TEMP TABLE saved_claim_files AS
        SELECT * FROM request_attachments WHERE claim_id IS NOT NULL;
      CREATE TABLE reimbursement_claims_new (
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
      INSERT INTO reimbursement_claims_new SELECT * FROM reimbursement_claims;
      DROP TABLE reimbursement_claims;
      ALTER TABLE reimbursement_claims_new RENAME TO reimbursement_claims;
      CREATE INDEX claims_by_employee ON reimbursement_claims(employee_id, expense_date);
      INSERT INTO request_attachments SELECT * FROM saved_claim_files;
      DROP TABLE saved_claim_files;
    `,
  },
  {
    version: '014_overtime_self_review',
    sql: `
      CREATE TABLE overtime_requests_new (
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
      INSERT INTO overtime_requests_new SELECT * FROM overtime_requests;
      DROP TABLE overtime_requests;
      ALTER TABLE overtime_requests_new RENAME TO overtime_requests;
      CREATE INDEX overtime_by_employee ON overtime_requests(employee_id, work_date, status);
    `,
  },
  {
    version: '015_directory_and_audit_indexes',
    sql: `
      CREATE INDEX employees_by_name ON employees(name COLLATE NOCASE, id);
      CREATE INDEX audit_by_module_id ON audit_log(module, id);
      CREATE INDEX audit_by_created_at ON audit_log(created_at, id);
      CREATE INDEX announcements_by_author ON announcements(author_id, created_at);
    `,
  },
  {
    version: '016_allow_departmentless_admin',
    disableForeignKeys: true,
    sql: `
      CREATE TABLE employees_new (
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
      INSERT INTO employees_new
        SELECT id, name, email, password_hash, phone, nationality, department_id, position,
          employment_type, start_date, end_date, role, disabled, work_location, work_schedule,
          manager_id, updated_at
        FROM employees;
      DROP TABLE employees;
      ALTER TABLE employees_new RENAME TO employees;
      CREATE INDEX employees_by_department ON employees(department_id);
      CREATE INDEX employees_by_name ON employees(name COLLATE NOCASE, id);
    `,
  },
]

export function runMigrations() {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `)

  const hasMigration = database.prepare('SELECT 1 FROM schema_migrations WHERE version = ?')
  const recordMigration = database.prepare('INSERT INTO schema_migrations (version) VALUES (?)')
  const applyMigrations = database.transaction((batch: Migration[]) => {
    for (const migration of batch) {
      if (hasMigration.get(migration.version)) continue
      database.exec(migration.sql)
      recordMigration.run(migration.version)
    }
  })
  let batch: Migration[] = []
  const applyBatch = () => {
    if (!batch.length) return
    applyMigrations.immediate(batch)
    batch = []
  }

  for (const migration of migrations) {
    if (hasMigration.get(migration.version)) continue
    if (!migration.disableForeignKeys) {
      batch.push(migration)
      continue
    }
    applyBatch()
    database.pragma('foreign_keys = OFF')
    try {
      database.transaction(() => {
        database.exec(migration.sql)
        const violations = database.pragma('foreign_key_check') as unknown[]
        if (violations.length) throw new Error('Database migration left foreign key violations.')
        recordMigration.run(migration.version)
      }).immediate()
    } finally {
      database.pragma('foreign_keys = ON')
    }
  }
  applyBatch()
}
