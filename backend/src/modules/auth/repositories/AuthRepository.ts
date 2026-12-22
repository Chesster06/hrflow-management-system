import { database } from '../../../database/Database.js'

export type LoginCredentials = { id: string; password_hash: string }
export type LoginAccount = { disabled: number; start_date: string; end_date: string }
export type SessionSummary = { id: string; userAgent: string; ip: string; last_seen: number; expires_at: number }
export type EmployeeAccount = {
  id: string; name: string; email: string; phone: string; role: 'admin' | 'employee'; nationality: string
  position: string; disabled: number; departmentId: string; department: string; employmentType: string
  startDate: string; endDate: string; workLocation: string; workSchedule: string
  managerId: string; managerName: string; updatedAt: string
}
export type SessionAccount = {
  id: string; name: string; email: string; role: 'admin' | 'employee'; departmentId: string
  disabled: number; start_date: string; end_date: string; sessionId: string; last_seen: number; expires_at: number
}

export function inAuthTransaction<T>(operation: () => T, immediate = false): T {
  const transaction = database.transaction(operation)
  return immediate ? transaction.immediate() : transaction()
}

export function readAdministratorSetupCode(): string | undefined {
  return database.prepare("SELECT value FROM system_settings WHERE key='first_administrator_setup_code'")
    .pluck().get() as string | undefined
}

export function listEmployeePermissions(employeeId: string): string[] {
  return database.prepare(`
    SELECT dp.page FROM department_permissions dp
    JOIN employees e ON e.department_id = dp.department_id
    WHERE e.id = ? ORDER BY dp.page
  `).pluck().all(employeeId) as string[]
}

export function findEmployeeAccount(employeeId: string): EmployeeAccount | undefined {
  return database.prepare(`
    SELECT e.id, e.name, e.email, e.phone, e.role, e.nationality, e.position, e.disabled,
      COALESCE(e.department_id,'') AS departmentId, COALESCE(d.name,'Unassigned') AS department,
      e.employment_type AS employmentType,
      e.start_date AS startDate, e.end_date AS endDate, e.work_location AS workLocation,
      e.work_schedule AS workSchedule, COALESCE(e.manager_id,'') AS managerId,
      COALESCE(m.name,'') AS managerName, e.updated_at AS updatedAt
    FROM employees e LEFT JOIN departments d ON d.id=e.department_id
    LEFT JOIN employees m ON m.id=e.manager_id WHERE e.id=?
  `).get(employeeId) as EmployeeAccount | undefined
}

export function anyEmployeesExist(): boolean {
  return Boolean(database.prepare('SELECT 1 FROM employees LIMIT 1').get())
}

export function insertSettingIfMissing(key: string, value: string) {
  database.prepare('INSERT OR IGNORE INTO system_settings (key, value) VALUES (?, ?)').run(key, value)
}

export function readSetting(key: string): string | undefined {
  return database.prepare('SELECT value FROM system_settings WHERE key = ?').pluck().get(key) as string | undefined
}

export function deleteSetting(key: string) {
  database.prepare('DELETE FROM system_settings WHERE key = ?').run(key)
}

export function findSessionAccount(tokenHash: string): SessionAccount | undefined {
  return database.prepare(`
    SELECT e.id, e.name, e.email, e.role, COALESCE(e.department_id,'') AS departmentId, e.disabled,
      e.start_date, e.end_date, s.id AS sessionId, s.last_seen, s.expires_at
    FROM sessions s JOIN employees e ON e.id=s.employee_id WHERE s.token_hash=?
  `).get(tokenHash) as SessionAccount | undefined
}

export function updateSessionLastSeen(sessionId: string, lastSeen: number) {
  database.prepare('UPDATE sessions SET last_seen=? WHERE id=?').run(lastSeen, sessionId)
}

export function deleteSession(sessionId: string) {
  database.prepare('DELETE FROM sessions WHERE id=?').run(sessionId)
}

export function deleteExpiredSessions(now: number) {
  database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
}

export function insertSession(session: {
  id: string; tokenHash: string; employeeId: string; userAgent: string; ip: string; lastSeen: number; expiresAt: number
}) {
  database.prepare(`INSERT INTO sessions(id, token_hash, employee_id, user_agent, ip, last_seen, expires_at)
    VALUES (?,?,?,?,?,?,?)`).run(session.id, session.tokenHash, session.employeeId, session.userAgent,
    session.ip, session.lastSeen, session.expiresAt)
}

export function removeExpiredAuthenticationAttempts(now: number) {
  database.prepare('DELETE FROM auth_attempts WHERE expires_at <= ?').run(now)
}

export function incrementAuthenticationAttempt(key: string, expiresAt: number): number {
  return database.prepare(`
    INSERT INTO auth_attempts (key, attempts, expires_at) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET attempts = attempts + 1 RETURNING attempts
  `).pluck().get(key, expiresAt) as number
}

export function deleteAuthenticationAttempt(key: string) {
  database.prepare('DELETE FROM auth_attempts WHERE key=?').run(key)
}

export function createAdministratorEmployee(fields: {
  id: string; name: string; email: string; passwordHash: string; department: string; position: string
}, departmentId: string | null) {
  if (departmentId) {
    database.prepare("INSERT INTO departments(id,code,name) VALUES (?,'HQ',?)").run(departmentId, fields.department)
  }
  database.prepare(`INSERT INTO employees (id,name,email,password_hash,role,department_id,position)
    VALUES (?,?,?,?,'admin',?,?)`).run(fields.id, fields.name, fields.email,
    fields.passwordHash, departmentId, fields.position)
}

export function findLoginCredentials(employeeId: string): LoginCredentials | undefined {
  return database.prepare('SELECT id,password_hash FROM employees WHERE id=? COLLATE NOCASE')
    .get(employeeId) as LoginCredentials | undefined
}

export function findLoginAccount(employeeId: string, passwordHash: string): LoginAccount | undefined {
  return database.prepare('SELECT disabled,start_date,end_date FROM employees WHERE id=? AND password_hash=?')
    .get(employeeId, passwordHash) as LoginAccount | undefined
}

export function listActiveSessions(employeeId: string, currentSessionId: string, now: number): SessionSummary[] {
  return database.prepare(`
    SELECT id, user_agent AS userAgent, ip, last_seen, expires_at FROM sessions
    WHERE employee_id=? AND expires_at>? ORDER BY id=? DESC, last_seen DESC
  `).all(employeeId, now, currentSessionId) as SessionSummary[]
}

export function deleteOwnedSession(sessionId: string, employeeId: string): boolean {
  return Boolean(database.prepare('DELETE FROM sessions WHERE id=? AND employee_id=?').run(sessionId, employeeId).changes)
}

export function readPasswordHash(employeeId: string): string {
  return database.prepare('SELECT password_hash FROM employees WHERE id=?').pluck().get(employeeId) as string
}

export function updatePasswordAndEndSessions(
  employeeId: string, currentSessionId: string, oldHash: string, newHash: string, now: number,
): boolean {
  const updated = database.prepare(`
    UPDATE employees SET password_hash=?, updated_at=CURRENT_TIMESTAMP
    WHERE id=? AND password_hash=? AND EXISTS (SELECT 1 FROM sessions WHERE id=? AND expires_at>?)
  `).run(newHash, employeeId, oldHash, currentSessionId, now)
  if (!updated.changes) return false
  database.prepare('DELETE FROM sessions WHERE employee_id=?').run(employeeId)
  return true
}
