import { databaseBaseline } from './DatabaseBaseline.js'
import { database } from './Database.js'

const legacyMigrationVersions = [
  '001_initial_system_schema',
  '002_accounts',
  '003_requests',
  '004_attendance',
  '005_workspace',
  '006_department_permissions',
  '007_remove_employee_permissions',
  '008_unlimited_payslip_files',
  '009_allow_correction_self_approval',
  '010_allow_remote_self_approval',
  '011_pair_attendance_corrections',
  '012_leave_self_review',
  '013_reimbursement_self_review',
  '014_overtime_self_review',
  '015_directory_and_audit_indexes',
  '016_allow_departmentless_admin',
] as const

const currentMigrationVersion = legacyMigrationVersions[legacyMigrationVersions.length - 1]

export function runMigrations() {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `)

  const appliedVersions = new Set(
    database.prepare('SELECT version FROM schema_migrations').pluck().all() as string[],
  )
  if (appliedVersions.has(currentMigrationVersion)) return
  if (appliedVersions.size) {
    throw new Error('This compact migration baseline supports fresh databases and databases at version 016.')
  }

  const hasExistingTables = database.prepare(`
    SELECT 1 FROM sqlite_master
    WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations'
    LIMIT 1
  `).get()
  if (hasExistingTables) {
    throw new Error('The database has tables but no migration history. Restore its migration history before starting HRFlow.')
  }

  const recordMigration = database.prepare('INSERT INTO schema_migrations (version) VALUES (?)')
  database.transaction(() => {
    database.exec(databaseBaseline)
    // Mark the squashed baseline as equivalent to the historical chain so either branch can read the database.
    for (const version of legacyMigrationVersions) recordMigration.run(version)
  }).immediate()
}
