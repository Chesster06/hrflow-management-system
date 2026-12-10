import type { RequestHandler } from 'express'
import { getSystemOverview } from '../services/SystemService.js'

export const getSystemInfo: RequestHandler = (_request, response) => {
  response.json(getSystemOverview())
}
