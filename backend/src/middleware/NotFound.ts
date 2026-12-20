import type { RequestHandler } from 'express'

export const notFound: RequestHandler = (request, response) => {
  const requestId = typeof response.locals.requestId === 'string' ? response.locals.requestId : undefined
  response.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${request.method} ${request.originalUrl} was not found`,
      ...(requestId ? { requestId } : {}),
    },
  })
}
