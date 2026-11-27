import { database } from './Database.js'
import { runMigrations } from './RunMigrations.js'

try {
  runMigrations()
  console.log('SQLite migrations complete.')
} finally {
  database.close()
}
