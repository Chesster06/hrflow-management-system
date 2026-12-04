import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { ApiError } from '../services/Access.js'

export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) return next(error)
  let status = 500
  let message = 'Unable to process this request.'
  if (error instanceof ApiError) {
    status = error.status
    message = error.message
  } else if (error instanceof ZodError) {
    status = 400
    const issue = error.issues[0]
    message = [issue.path.join('.'), issue.message].filter(Boolean).join(' — ')
  } else if (error.type === 'entity.parse.failed') {
    status = 400
    message = 'Invalid JSON.'
  } else if (error.type === 'entity.too.large') {
    status = 413
    message = 'The upload is too large.'
  } else if (error.code?.startsWith('SQLITE_CONSTRAINT')) {
    status = 409
    message = 'This record conflicts with existing data.'
  } else if (error.code === 'SQLITE_BUSY') {
    status = 503
    message = 'Database is busy. Please try again.'
  } else {
    console.error('Request failed', error.name, error.code ?? '', error.stack?.split('\n').slice(1, 4).join('\n'))
  }
  const requestId = typeof response.locals.requestId === 'string' ? response.locals.requestId : undefined
  response.status(status).json({
    error: {
      code: status === 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_FAILED',
      message,
      ...(requestId ? { requestId } : {}),
    },
  })
}
