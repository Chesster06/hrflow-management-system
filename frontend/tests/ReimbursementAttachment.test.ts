import assert from 'node:assert/strict'
import { canPreviewAttachment, formatAttachmentSize } from '../src/utils/FileAttachments.ts'

assert.equal(formatAttachmentSize(0), '0 B')
assert.equal(formatAttachmentSize(1536), '1.5 KB')

assert.equal(canPreviewAttachment('application/pdf'), true)
assert.equal(canPreviewAttachment('image/jpeg'), true)
assert.equal(canPreviewAttachment('image/png'), true)
assert.equal(canPreviewAttachment('text/plain'), true)
assert.equal(canPreviewAttachment('text/html'), false)
assert.equal(canPreviewAttachment('image/svg+xml'), false)
assert.equal(canPreviewAttachment(''), false)

console.log('PASS: reimbursement attachment helpers')
