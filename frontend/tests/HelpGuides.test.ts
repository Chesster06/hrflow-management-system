import assert from 'node:assert/strict'
import test from 'node:test'
import { pageDefinitions } from '../src/config/PageDefinitions.ts'
import { searchHelp, starterGuides } from '../src/pages/HelpGuides.ts'

test('empty searches show six starter guides and shortcuts return one answer', () => {
  assert.equal(searchHelp('  ').length, 6)
  for (const item of starterGuides) assert.deepEqual(searchHelp(item.question), [item])
  assert.deepEqual(searchHelp('xyz12345'), [])
})

test('every page name has a searchable guide', () => {
  for (const { title } of Object.values(pageDefinitions)) {
    assert.ok(searchHelp(title).length, title)
  }
})

test('search finds topics beyond the starter list in multiple search forms', () => {
  for (const [query, expected] of [
    ['sick leave', 'sick leave'],
    ['forgot password', 'forgot'],
    ['payslip', 'payslip'],
    ['REVOKE remote approval', 'revoke remote'],
    ['leave approval', 'review requests'],
    ['ip address', 'audit trail'],
    ['how do I export reports?', 'export reports'],
  ]) assert.ok(searchHelp(query)[0]?.question.toLowerCase().includes(expected), query)
  assert.ok(searchHelp('attendance').length > 6)
})
