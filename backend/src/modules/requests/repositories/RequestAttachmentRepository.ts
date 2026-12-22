import { database } from '../../../database/Database.js'

export function insertRequestAttachment(record: {
  id: string; leaveId: string | null; claimId: string | null; name: string; type: string; content: Buffer
}) {
  database.prepare(`
    INSERT INTO request_attachments (id, leave_id, claim_id, name, mime_type, content)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(record.id, record.leaveId, record.claimId, record.name, record.type, record.content)
}

export function findAccessibleAttachment(attachmentId: string, employeeId: string, canReviewLeave: boolean, canReviewReimbursement: boolean) {
  return database.prepare(`
    SELECT a.name, a.mime_type AS type, a.content
    FROM request_attachments a
    LEFT JOIN leave_requests l ON l.id = a.leave_id
    LEFT JOIN reimbursement_claims c ON c.id = a.claim_id
    WHERE a.id = ? AND (
      (l.id IS NOT NULL AND (l.employee_id = ? OR ?))
      OR (c.id IS NOT NULL AND (c.employee_id = ? OR ?))
    )
  `).get(attachmentId, employeeId, Number(canReviewLeave), employeeId, Number(canReviewReimbursement)) as
    { name: string; type: string; content: Buffer } | undefined
}
