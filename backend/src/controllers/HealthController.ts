import type { RequestHandler } from 'express'

export const getHealthStatus: RequestHandler = (_request, response) => {
  response.json({
    status: 'ok',
    service: 'hrflow-management-system-api',
    timestamp: new Date().toISOString(),
  })
}
