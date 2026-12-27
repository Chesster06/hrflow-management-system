import Database from 'better-sqlite3'
import { copyFileSync, existsSync, linkSync, renameSync, rmSync, statSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function seedDatabase({ sourcePath, destinationPath, replaceExisting = false, sourceIsSnapshot = false }) {
  const source = resolve(sourcePath)
  const destination = resolve(destinationPath)

  if (existsSync(destination)) {
    if (!statSync(destination).isFile()) {
      throw new Error(`Destination SQLite path is not a file: ${destination}`)
    }
    if (!replaceExisting) return 'skipped'
  }

  if (!existsSync(source) || !statSync(source).isFile()) {
    throw new Error(`Source SQLite database not found: ${source}`)
  }

  const temporaryDestination = `${destination}.seed-${randomUUID()}.tmp`
  if (sourceIsSnapshot) {
    // The host already created this consistent SQLite online-backup snapshot.
    copyFileSync(source, temporaryDestination)
  } else {
    const sourceDatabase = new Database(source, { readonly: true, fileMustExist: true })
    try {
      // SQLite's online backup API includes committed pages still present in the WAL.
      await sourceDatabase.backup(temporaryDestination)
    } finally {
      sourceDatabase.close()
    }
  }

  try {
    const snapshot = new Database(temporaryDestination, { readonly: true, fileMustExist: true })
    try {
      if (snapshot.pragma('quick_check', { simple: true }) !== 'ok') {
        throw new Error('SQLite seed backup check failed.')
      }
    } finally {
      snapshot.close()
    }

    if (replaceExisting) {
      rmSync(`${destination}-wal`, { force: true })
      rmSync(`${destination}-shm`, { force: true })
      renameSync(temporaryDestination, destination)
      return 'copied'
    }

    try {
      // Same-directory hard link publishes the verified file atomically and never overwrites a racing destination.
      linkSync(temporaryDestination, destination)
      return 'copied'
    } catch (error) {
      if (error?.code === 'EEXIST') return 'skipped'
      throw error
    }
  } finally {
    rmSync(temporaryDestination, { force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const replaceExisting = process.argv.includes('--replace') || process.env.SEED_REPLACE === 'true'
    const sourceIsSnapshot = process.argv.includes('--snapshot') || process.env.SEED_SOURCE_IS_SNAPSHOT === 'true'
    const result = await seedDatabase({
      sourcePath: process.env.SEED_SOURCE_DATABASE ?? '/source/hr-management.sqlite',
      destinationPath: process.env.DATABASE_FILE ?? '/data/hr-management.sqlite',
      replaceExisting,
      sourceIsSnapshot,
    })
    console.log(result === 'skipped'
      ? 'Docker SQLite database already exists; leaving it unchanged.'
      : replaceExisting
        ? 'Replaced the Docker SQLite database with the local copy.'
        : sourceIsSnapshot
          ? 'Copied the verified SQLite snapshot into the Docker volume.'
          : 'Created a verified SQLite database copy.')
  } catch (error) {
    console.error(`SQLite initialization failed: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
