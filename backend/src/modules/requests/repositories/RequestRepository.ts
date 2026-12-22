import { database } from '../../../database/Database.js'

export type RequestKind = 'leave' | 'reimbursement' | 'overtime'
type RequestDefinition = { table: string; attachmentParent: string | null; fields: string }
export type RequestListRow = {
  id: string; employeeId: string; employee: string; createdAt: string; status: string;
  reviewerId: string | null; decidedAt: string | null; attachments: string
}

const requestDefinitions: Record<RequestKind, RequestDefinition> = {
  leave: {
    table: 'leave_requests', attachmentParent: 'leave_id',
    fields: 'r.leave_type AS leaveType, r.start_date AS startDate, r.end_date AS endDate, r.days, r.reason',
  },
  reimbursement: {
    table: 'reimbursement_claims', attachmentParent: 'claim_id',
    fields: 'r.claim_type AS claimType, r.expense_date AS expenseDate, r.amount_sen AS amountSen, r.description',
  },
  overtime: {
    table: 'overtime_requests', attachmentParent: null,
    fields: 'r.work_date AS workDate, r.start_time AS startTime, r.end_time AS endTime, r.minutes, r.reason',
  },
}

function selectFor(kind: RequestKind) {
  const definition = requestDefinitions[kind]
  const attachments = definition.attachmentParent ? `(
    SELECT json_group_array(json_object('id', id, 'name', name, 'type', mime_type, 'size', length(content)))
    FROM request_attachments WHERE ${definition.attachmentParent} = r.id
  )` : "'[]'"
  return `
    SELECT r.id, r.employee_id AS employeeId, e.name AS employee, r.created_at AS createdAt, r.status,
           r.reviewer_id AS reviewerId, r.decided_at AS decidedAt, ${definition.fields}, ${attachments} AS attachments
    FROM ${definition.table} r JOIN employees e ON e.id = r.employee_id
  `
}

export function inRequestTransaction<T>(operation: () => T, immediate = false): T {
  const transaction = database.transaction(operation)
  return immediate ? transaction.immediate() : transaction()
}

export function findRequest(kind: RequestKind, requestId: string): RequestListRow | undefined {
  return database.prepare(selectFor(kind) + ' WHERE r.id = ?').get(requestId) as RequestListRow | undefined
}

export function listEmployeeRequests(kind: RequestKind, employeeId: string): RequestListRow[] {
  return database.prepare(selectFor(kind) + ' WHERE r.employee_id = ? ORDER BY r.created_at DESC, r.rowid DESC')
    .all(employeeId) as RequestListRow[]
}

export function listRequestsForReview(kind: RequestKind): RequestListRow[] {
  return database.prepare(selectFor(kind) + ' ORDER BY r.created_at DESC, r.rowid DESC').all() as RequestListRow[]
}

export function findRequestEmployeeAndStatus(kind: RequestKind, requestId: string) {
  const table = requestDefinitions[kind].table
  return database.prepare(`SELECT employee_id, status FROM ${table} WHERE id=?`).get(requestId) as
    { employee_id: string; status: string } | undefined
}

export function decideRequest(kind: RequestKind, requestId: string, status: 'approved' | 'rejected', reviewerId: string, decidedAt: string): boolean {
  const table = requestDefinitions[kind].table
  return Boolean(database.prepare(`
    UPDATE ${table} SET status = ?, reviewer_id = ?, decided_at = ? WHERE id = ? AND status = 'pending'
  `).run(status, reviewerId, decidedAt, requestId).changes)
}

export function revokeRequest(kind: RequestKind, requestId: string, reviewerId: string, decidedAt: string): boolean {
  const table = requestDefinitions[kind].table
  return Boolean(database.prepare(`
    UPDATE ${table} SET status = 'rejected', reviewer_id = ?, decided_at = ?
    WHERE id = ? AND status = 'approved'
  `).run(reviewerId, decidedAt, requestId).changes)
}

export function deletePendingRequest(kind: 'leave' | 'overtime', requestId: string, employeeId: string): boolean {
  if (kind === 'leave') database.prepare('DELETE FROM request_attachments WHERE leave_id = ?').run(requestId)
  const table = requestDefinitions[kind].table
  return Boolean(database.prepare(`DELETE FROM ${table} WHERE id = ? AND employee_id = ? AND status = 'pending'`)
    .run(requestId, employeeId).changes)
}
