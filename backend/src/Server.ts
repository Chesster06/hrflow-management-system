import { createApp } from './CreateApp.js'
import { environment } from './config/Environment.js'
import { database } from './database/Database.js'
import { readFileSync } from 'node:fs'
import { createServer as httpServer } from 'node:http'
import { createServer as httpsServer } from 'node:https'
import { fileURLToPath } from 'node:url'

const webRoot = environment.nodeEnv === 'production'
  ? fileURLToPath(new URL('../../frontend/dist/', import.meta.url)) : undefined
const app = createApp(webRoot)
const server = environment.tls
  ? httpsServer({ cert: readFileSync(environment.tls.cert), key: readFileSync(environment.tls.key) }, app)
  : httpServer(app)
server.listen(environment.port, environment.host, () => {
  if (app.locals.setupCode) console.log('HRFlow first administrator setup code:', app.locals.setupCode)
  console.log(`${webRoot ? 'HRFlow production' : 'System API'} listening on ${environment.localOrigin}`)
})

function shutdown(signal: string) {
  console.log(`${signal} received. Closing System API.`)
  server.close(() => {
    database.close()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
