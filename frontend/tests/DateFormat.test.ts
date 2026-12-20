import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatMalaysiaTimestamp, malaysiaToday } from '../src/utils/DateFormat.ts'

test('Malaysia date helpers keep calendar output deterministic', () => {
  assert.equal(malaysiaToday(new Date('2026-12-20T16:00:00.000Z')), '2026-12-21')
  assert.match(formatMalaysiaTimestamp('2026-12-20 16:00:00'), /21 Dec 2026/)
  assert.equal(formatMalaysiaTimestamp('not-a-date'), '')
  assert.equal(formatMalaysiaTimestamp(), '')
})
