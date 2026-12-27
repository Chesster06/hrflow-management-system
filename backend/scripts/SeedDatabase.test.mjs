import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import Database from 'better-sqlite3'
import { seedDatabase } from './SeedDatabase.mjs'

async function withTempDirectory(run) {
  const directory = mkdtempSync(join(tmpdir(), 'hrflow-seed-test-'))
  try {
    return await run(directory)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

function createDatabase(path, value) {
  const database = new Database(path)
  database.pragma('journal_mode = WAL')
  database.exec('CREATE TABLE records (value TEXT NOT NULL)')
  database.prepare('INSERT INTO records (value) VALUES (?)').run(value)
  database.close()
}

test('copies a consistent SQLite database into an empty destination', async () => {
  await withTempDirectory(async directory => {
    const sourcePath = join(directory, 'source.sqlite')
    const destinationPath = join(directory, 'volume', 'hr-management.sqlite')
    mkdirSync(join(directory, 'volume'))
    createDatabase(sourcePath, 'existing HR data')

    assert.equal(await seedDatabase({ sourcePath, destinationPath }), 'copied')

    const destination = new Database(destinationPath, { readonly: true, fileMustExist: true })
    try {
      assert.equal(destination.prepare('SELECT value FROM records').get().value, 'existing HR data')
      assert.equal(destination.pragma('quick_check', { simple: true }), 'ok')
    } finally {
      destination.close()
    }
  })
})

test('copies a prevalidated host snapshot without changing its SQLite bytes', async () => {
  await withTempDirectory(async directory => {
    const sourcePath = join(directory, 'snapshot.sqlite')
    const destinationPath = join(directory, 'volume', 'hr-management.sqlite')
    mkdirSync(join(directory, 'volume'))
    createDatabase(sourcePath, 'snapshot data')
    const originalBytes = readFileSync(sourcePath)

    assert.equal(await seedDatabase({ sourcePath, destinationPath, sourceIsSnapshot: true }), 'copied')
    assert.deepEqual(readFileSync(destinationPath), originalBytes)
  })
})

test('skips an existing Docker database without overwriting it', async () => {
  await withTempDirectory(async directory => {
    const sourcePath = join(directory, 'source.sqlite')
    const destinationPath = join(directory, 'volume', 'hr-management.sqlite')
    mkdirSync(join(directory, 'volume'))
    createDatabase(sourcePath, 'local data')
    createDatabase(destinationPath, 'Docker data')

    assert.equal(await seedDatabase({ sourcePath, destinationPath }), 'skipped')

    const destination = new Database(destinationPath, { readonly: true, fileMustExist: true })
    try {
      assert.equal(destination.prepare('SELECT value FROM records').get().value, 'Docker data')
    } finally {
      destination.close()
    }
  })
})

test('replaces an existing Docker database only with explicit opt-in', async () => {
  await withTempDirectory(async directory => {
    const sourcePath = join(directory, 'source.sqlite')
    const destinationPath = join(directory, 'volume', 'hr-management.sqlite')
    mkdirSync(join(directory, 'volume'))
    createDatabase(sourcePath, 'local data')
    createDatabase(destinationPath, 'Docker data')

    assert.equal(await seedDatabase({ sourcePath, destinationPath, replaceExisting: true }), 'copied')

    const destination = new Database(destinationPath, { readonly: true, fileMustExist: true })
    try {
      assert.equal(destination.prepare('SELECT value FROM records').get().value, 'local data')
    } finally {
      destination.close()
    }
  })
})

test('fails when the local source database is missing', async () => {
  await withTempDirectory(async directory => {
    const sourcePath = join(directory, 'missing.sqlite')
    const destinationPath = join(directory, 'volume', 'hr-management.sqlite')
    mkdirSync(join(directory, 'volume'))

    await assert.rejects(
      seedDatabase({ sourcePath, destinationPath }),
      /Source SQLite database not found/,
    )
  })
})
