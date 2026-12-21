import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { database } from '../database/Database.js'
import { ApiError, hasPermission, type AuthenticatedUser } from './Access.js'

const maxFileBytes = 5 * 1024 * 1024
const maxTotalBytes = 10 * 1024 * 1024
const attachment = z.strictObject({
  name: z.string().trim().min(1).max(150).refine(
    (name) => !/^[.]|[<>:"/\\|?*\p{Cc}\p{Cf}]/u.test(name),
    'Choose a file with a valid name.',
  ),
  type: z.enum(['image/png', 'image/jpeg', 'application/pdf']),
  base64: z.string().min(1).max(Math.ceil(maxFileBytes / 3) * 4, 'Each file must be 5 MB or smaller.'),
})

export const attachments = z.array(attachment).max(5, 'Attach up to five files.').default([])

function matchesFileType(file: z.infer<typeof attachment>, bytes: Buffer) {
  switch (file.type) {
    case 'image/png':
      return /\.png$/i.test(file.name)
        && bytes.subarray(0, 16).equals(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'))
        && bytes.subarray(-12).equals(Buffer.from('0000000049454e44ae426082', 'hex'))
    case 'image/jpeg':
      return /\.jpe?g$/i.test(file.name)
        && bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))
        && bytes.subarray(-2).equals(Buffer.from('ffd9', 'hex'))
    case 'application/pdf':
      return /\.pdf$/i.test(file.name)
        && bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))
        && bytes.subarray(-1024).includes('%%EOF')
  }
}

export function saveAttachments(parent: { leaveId: string } | { claimId: string }, files: z.infer<typeof attachments>) {
  const insert = database.prepare(`
    INSERT INTO request_attachments (id, leave_id, claim_id, name, mime_type, content)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  let totalBytes = 0
  for (const file of files) {
    const bytes = Buffer.from(file.base64, 'base64')
    totalBytes += bytes.length
    if (bytes.length > maxFileBytes || totalBytes > maxTotalBytes) {
      throw new ApiError(400, 'Files must be at most 5 MB each and 10 MB in total.')
    }
    if (bytes.toString('base64') !== file.base64 || !matchesFileType(file, bytes)) {
      throw new ApiError(400, 'Attach a valid PDF, JPEG or PNG with a matching filename.')
    }
    insert.run(randomUUID(), 'leaveId' in parent ? parent.leaveId : null,
      'claimId' in parent ? parent.claimId : null, file.name, file.type, bytes)
  }
}

export function readAttachment(currentUser: AuthenticatedUser, attachmentId: string) {
  const file = database.prepare(`
    SELECT a.name, a.mime_type AS type, a.content
    FROM request_attachments a
    LEFT JOIN leave_requests l ON l.id = a.leave_id
    LEFT JOIN reimbursement_claims c ON c.id = a.claim_id
    WHERE a.id = ? AND (
      (l.id IS NOT NULL AND (l.employee_id = ? OR ?))
      OR (c.id IS NOT NULL AND (c.employee_id = ? OR ?))
    )
  `).get(attachmentId, currentUser.id, Number(hasPermission(currentUser, 'leave-approval')), currentUser.id, Number(hasPermission(currentUser, 'reimbursement-approval'))) as
    { name: string; type: string; content: Buffer } | undefined
  if (!file) throw new ApiError(404, 'Attachment not found.')
  return file
}
