import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import cors from 'cors'
import express, { type Express } from 'express'
import helmet from 'helmet'
import { environment } from './config/Environment.js'
import { getHealthStatus } from './controllers/HealthController.js'
import { runMigrations } from './database/RunMigrations.js'
import { errorHandler } from './middleware/ErrorHandler.js'
import { notFound } from './middleware/NotFound.js'
import { requestId } from './middleware/RequestId.js'
import { getOrCreateSetupCode } from './modules/auth/services/Accounts.js'
import { ApiError } from './shared/Access.js'
import apiRoutes from './routes/ApiRoutes.js'

export function createApp(webRoot?: string): Express {
  runMigrations()
  const app = express()
  app.locals.setupCode = getOrCreateSetupCode()

  app.disable('x-powered-by')
  app.use(requestId)
  if (environment.trustProxyHops > 0) {
    const trustedProxyAddresses = new Set(environment.trustProxyAddresses)
    app.set('trust proxy', (address: string, hop: number) =>
      hop < environment.trustProxyHops && (hop > 0 || trustedProxyAddresses.has(address)
        || ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address)))
  }
  app.use(environment.tls || environment.trustProxyHops > 0 && environment.nodeEnv === 'production'
    ? helmet()
    : helmet({ contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } } }))
  app.use((request, response, next) => {
    response.set('Cache-Control', 'no-store')
    const origin = request.get('Origin')
    if (origin && !environment.corsOrigins.includes(origin)) throw new ApiError(403, 'Invalid origin.')
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.get('X-HRFlow') !== '1') {
      throw new ApiError(403, 'Missing request header.')
    }
    next()
  })
  app.use(cors({ origin: environment.corsOrigins, credentials: true }))
  app.get('/api/health', getHealthStatus)
  app.use('/api/v1', apiRoutes)
  if (webRoot) {
    const routes = new Set<string>(JSON.parse(readFileSync(join(webRoot, 'routes.json'), 'utf8')))
    const index = readFileSync(join(webRoot, 'index.html'))
    app.use('/api', notFound)
    app.use(express.static(webRoot, { index: false, redirect: false }))
    app.get(/.*/, (request, response, next) => {
      if (!request.accepts('html') || request.path.includes('.')) return next()
      const path = request.path.slice(1).replace(/\/$/, '')
      response.status(request.path === '/' || routes.has(path) ? 200 : 404).type('html').send(index)
    })
  }
  app.use(notFound)
  app.use(errorHandler)
  return app
}
