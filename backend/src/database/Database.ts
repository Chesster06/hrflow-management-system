import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { environment } from '../config/Environment.js'

const inMemory = environment.databaseFile === ':memory:'
const databasePath = inMemory ? ':memory:' : resolve(environment.databaseFile)
if (!inMemory) mkdirSync(dirname(databasePath), { recursive: true })

export const database = new Database(databasePath)

database.pragma('busy_timeout = 5000')
database.pragma('journal_mode = WAL')
database.pragma('foreign_keys = ON')
