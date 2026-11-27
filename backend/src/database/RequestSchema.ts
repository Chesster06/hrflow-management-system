const requestColumns = `
  id TEXT PRIMARY KEY NOT NULL,
  employee_id TEXT NOT NULL REFERENCES employees(id),
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
  reviewer_id TEXT REFERENCES employees(id),
  decided_at TEXT CHECK(
    (status = 'pending' AND reviewer_id IS NULL AND decided_at IS NULL)
    OR (status <> 'pending' AND reviewer_id IS NOT NULL AND decided_at IS NOT NULL)
  )
`

export const requestSchema = `
  CREATE TABLE IF NOT EXISTS leave_requests (
    ${requestColumns},
    leave_type TEXT NOT NULL CHECK(leave_type IN ('annual-leave', 'sick-leave', 'emergency-leave', 'unpaid-leave')),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL CHECK(end_date >= start_date),
    days INTEGER NOT NULL CHECK(days > 0),
    reason TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS leave_by_employee ON leave_requests(employee_id, start_date, end_date);

  CREATE TABLE IF NOT EXISTS reimbursement_claims (
    ${requestColumns},
    claim_type TEXT NOT NULL,
    expense_date TEXT NOT NULL,
    amount_sen INTEGER NOT NULL CHECK(typeof(amount_sen) = 'integer' AND amount_sen > 0),
    description TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS claims_by_employee ON reimbursement_claims(employee_id, expense_date);

  CREATE TABLE IF NOT EXISTS overtime_requests (
    ${requestColumns},
    work_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL CHECK(end_time > start_time),
    minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 1439),
    reason TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS overtime_by_employee ON overtime_requests(employee_id, work_date, status);

  CREATE TABLE IF NOT EXISTS request_attachments (
    id TEXT PRIMARY KEY NOT NULL,
    leave_id TEXT REFERENCES leave_requests(id) ON DELETE CASCADE,
    claim_id TEXT REFERENCES reimbursement_claims(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    mime_type TEXT NOT NULL CHECK(mime_type IN ('application/pdf', 'image/png', 'image/jpeg')),
    content BLOB NOT NULL CHECK(length(content) BETWEEN 1 AND 5242880),
    CHECK((leave_id IS NULL) <> (claim_id IS NULL))
  );
  CREATE INDEX IF NOT EXISTS files_by_leave ON request_attachments(leave_id);
  CREATE INDEX IF NOT EXISTS files_by_claim ON request_attachments(claim_id);
`
