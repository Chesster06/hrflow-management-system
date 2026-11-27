import type { RequestHandler } from 'express'
import { database } from '../database/Database.js'
import { environment } from '../config/Environment.js'

export const getHealthStatus: RequestHandler = (_request, response) => {
  response.json({
    status: 'ok',
    service: 'hrflow-management-system-api',
    environment: environment.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    database: database.open ? 'ready' : 'closed',
    checks: { database: database.open },
    nodeVersion: process.version,
    timestamp: new Date().toISOString(),
  })
}
