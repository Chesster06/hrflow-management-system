import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { environment } from '../config/Environment.js'

export async function backupDatabase() {
  if (environment.databaseFile === ':memory:') throw new Error('Backups require a SQLite file.')
  const source = resolve(environment.databaseFile)
  const database = new Database(source, { readonly: true, fileMustExist: true })
  const timestamp = new Date().toISOString().replaceAll(':', '-')
  const filename = basename(source, extname(source)) + '-backup-' + timestamp + '-' + randomUUID().slice(0, 8) + '.sqlite'
  const destination = join(dirname(source), filename)
  try {
    // SQLite's online backup includes changes still in the write-ahead log.
    await database.backup(destination)
    const snapshot = new Database(destination, { fileMustExist: true })
    try {
      // Keep the snapshot portable without sidecar files. The live database stays in WAL mode.
      snapshot.pragma('journal_mode = DELETE')
      if (snapshot.pragma('quick_check', { simple: true }) !== 'ok') throw new Error('SQLite backup check failed.')
    } finally {
      snapshot.close()
    }
    return destination
  } finally {
    database.close()
  }
}

if (import.meta.main) console.log('SQLite backup saved to', await backupDatabase())
