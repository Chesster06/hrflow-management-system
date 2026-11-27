export const accountSchema = `
  CREATE TABLE departments (
    id TEXT PRIMARY KEY NOT NULL,
    code TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    head_id TEXT REFERENCES employees(id),
    description TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE employees (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    nationality TEXT NOT NULL DEFAULT '',
    department_id TEXT NOT NULL REFERENCES departments(id),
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
    CHECK (end_date = '' OR start_date <= end_date)
  );
  CREATE INDEX employees_by_department ON employees(department_id);

  CREATE TABLE permissions (
    employee_id TEXT NOT NULL REFERENCES employees(id),
    page TEXT NOT NULL,
    PRIMARY KEY (employee_id, page)
  );
  CREATE TABLE sessions (
    id TEXT NOT NULL PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    employee_id TEXT NOT NULL REFERENCES employees(id),
    user_agent TEXT NOT NULL,
    ip TEXT NOT NULL,
    last_seen INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX sessions_by_employee ON sessions(employee_id, expires_at);
  CREATE INDEX sessions_by_expiry ON sessions(expires_at);
  CREATE TABLE auth_attempts (
    key TEXT PRIMARY KEY NOT NULL,
    attempts INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX attempts_by_expiry ON auth_attempts(expires_at);
  CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY,
    employee_id TEXT NOT NULL REFERENCES employees(id),
    action TEXT NOT NULL,
    module TEXT NOT NULL,
    target_id TEXT NOT NULL,
    ip TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX audit_by_employee ON audit_log(employee_id, id);
`
