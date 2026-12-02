import { randomUUID } from 'node:crypto'
import type { RequestHandler } from 'express'

const requestIdPattern = /^[A-Za-z0-9._-]{1,80}$/

export const requestId: RequestHandler = (request, response, next) => {
  const supplied = request.get('X-Request-Id')?.trim()
  const id = supplied && requestIdPattern.test(supplied) ? supplied : randomUUID()
  response.locals.requestId = id
  response.setHeader('X-Request-Id', id)
  next()
}
