import assert from 'node:assert/strict'
import test from 'node:test'
import { pageDefinitions, pageFromPath, pagePath } from '../src/config/PageDefinitions.ts'
import { mainMenuItems } from '../src/config/NavigationMenu.ts'

test('every sidebar destination has its own address', () => {
  const pages = mainMenuItems.flatMap(item => item.children ?? [item]).map(item => item.pageKey)
  pages.push('settings', 'help-and-support')
  assert.deepEqual(pages.sort(), Object.keys(pageDefinitions).sort())
  for (const page of pages) {
    assert.ok(page)
    assert.equal(pageFromPath(pagePath(page)), page)
    assert.equal(pageFromPath(pagePath(page) + '/'), page)
  }
  assert.equal(pageFromPath('/'), 'dashboard')
})

test('unknown paths never resolve to a workspace page', () => {
  for (const path of ['/unknown', '/settings/missing', '/constructor', '/__proto__', '/dashboard//']) {
    assert.equal(pageFromPath(path), null)
  }
})
