import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError, errorMessage } from '../src/api/Api.ts'

test('API error formatting keeps a support reference without hiding the message', () => {
  const error = new ApiError('Unable to save the employee.', 500, 'INTERNAL_SERVER_ERROR', 'case-2048')

  assert.equal(error.status, 500)
  assert.equal(error.code, 'INTERNAL_SERVER_ERROR')
  assert.equal(errorMessage(error), 'Unable to save the employee. (Reference: case-2048)')
  assert.equal(errorMessage(new Error('network down')), 'network down')
  assert.equal(errorMessage('unknown', 'Try again later.'), 'Try again later.')
})
