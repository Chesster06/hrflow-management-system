import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isEmployeeAccessExpired } from '../src/types/EmployeeTypes.ts'

const today = new Date('2026-12-15T12:00:00')

test('revokes temporary employee access after the end date', () => {
  assert.equal(isEmployeeAccessExpired({ employmentType: 'Contract', endDate: '2026-12-14' }, today), true)
  assert.equal(isEmployeeAccessExpired({ employmentType: 'Intern', endDate: '2026-12-15' }, today), false)
  assert.equal(isEmployeeAccessExpired({ employmentType: 'Permanent', endDate: '2026-12-14' }, today), false)
})
