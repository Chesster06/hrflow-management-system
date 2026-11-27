export const workspaceSchema = `
  CREATE TABLE payslips (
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
  CREATE INDEX payslips_by_period ON payslips(period,department_id);
  CREATE TABLE announcements (
    id TEXT PRIMARY KEY NOT NULL,
    message TEXT NOT NULL,
    author_id TEXT NOT NULL REFERENCES employees(id),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX announcements_by_date ON announcements(created_at);
`
