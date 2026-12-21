import { useEffect, useRef, useState } from 'react'
import { api } from '../../api/Api'
import type { LeaveRequest, LeaveSubmission } from '../../config/LeaveTypes'
import type { ClaimSubmission, ReimbursementClaim } from '../../data/ReimbursementClaims'
import { encodeFiles } from '../../utils/FileAttachments'
import type { Decision, OvertimeRequest, OvertimeSubmission } from './RequestTypes'

type Records = { leave: LeaveRequest; reimbursement: ReimbursementClaim; overtime: OvertimeRequest }
type Submissions = { leave: LeaveSubmission; reimbursement: ClaimSubmission; overtime: OvertimeSubmission }

const revokeMessages: Record<keyof Records, string> = {
  leave: 'Leave approval revoked. The request is now rejected.',
  reimbursement: 'Reimbursement approval revoked. The claim is now rejected.',
  overtime: 'OT approval revoked. The request is now rejected.',
}

export function formatRequestDate(isoDate: string) {
  return new Date(isoDate + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur',
  })
}

export function formatAmount(amountInSen: number) {
  return `RM ${(amountInSen / 100).toFixed(2)}`
}

export function formatHours(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

export function useRequests<K extends keyof Records>(kind: K, mode: 'history' | 'review' | 'new') {
  const path = '/requests/' + kind
  const [records, setRecords] = useState<Records[K][]>([])
  const [loading, setLoading] = useState(mode !== 'new')
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    let isRequestEffectActive = true
    if (mode !== 'new') {
      setLoading(true)
      setLoadError('')
      api<Records[K][]>(path + (mode === 'review' ? '/review' : ''))
        .then((requestRecords) => { if (isRequestEffectActive) setRecords(requestRecords) })
        .catch((error: Error) => { if (isRequestEffectActive) setLoadError(error.message) })
        .finally(() => { if (isRequestEffectActive) setLoading(false) })
    }
    return () => {
      isRequestEffectActive = false
      mounted.current = false
    }
  }, [path, mode, attempt])

  useEffect(() => {
    if (!(loadError || saveError || confirmation)) return
    const timeout = window.setTimeout(() => {
      setLoadError('')
      setSaveError('')
      setConfirmation('')
    }, confirmation ? 4000 : 6000)
    return () => window.clearTimeout(timeout)
  }, [loadError, saveError, confirmation])

  async function save(action: () => Promise<Records[K]>, message: string) {
    if (loading || saving || loadError) return false
    setSaving(true)
    setSaveError('')
    setConfirmation('')
    try {
      const saved = await action()
      if (!mounted.current) return false
      setRecords((currentRecords) => mode === 'review'
        ? currentRecords.map((requestRecord) => requestRecord.id === saved.id ? saved : requestRecord)
        : [saved, ...currentRecords])
      setConfirmation(message)
      return true
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save. Please try again.')
      return false
    } finally {
      setSaving(false)
    }
  }

  function submit(input: Submissions[K]) {
    return save(async () => {
      const body = 'attachments' in input ? { ...input, attachments: await encodeFiles(input.attachments) } : input
      return api<Records[K]>(path, 'POST', body)
    }, 'Request submitted for approval.')
  }

  function decide(requestId: string, status: Decision) {
    return save(() => api<Records[K]>(`${path}/${encodeURIComponent(requestId)}/decision`, 'POST', { status }),
      status === 'approved' ? 'Request approved.' : 'Request rejected.')
  }

  const requestError = loadError || saveError
  const feedback = requestError ? (
    <div role="alert" className="app-toast app-toast-error">
      <span>{requestError}</span>
      {(loadError || mode === 'review') && (
        <button type="button" className="app-toast-action" onClick={() => {
          setSaveError('')
          setAttempt((attemptCount) => attemptCount + 1)
        }}>Reload</button>
      )}
    </div>
  ) : loading || saving ? (
    <div role="status" className="app-toast app-toast-info">{loading ? 'Loading requests…' : 'Saving…'}</div>
  ) : confirmation ? (
    <div role="status" className="app-toast app-toast-success">{confirmation}</div>
  ) : null

  function revokeRequest(requestId: string) {
    return save(() => api<Records[K]>(`${path}/${encodeURIComponent(requestId)}/revoke`, 'POST'), revokeMessages[kind])
  }

  const revokeLeave = revokeRequest

  async function cancelRequest(requestId: string) {
    if (loading || saving || loadError) return false
    setSaving(true)
    setSaveError('')
    setConfirmation('')
    try {
      await api<void>(path + '/' + encodeURIComponent(requestId) + '/cancel', 'POST')
      if (!mounted.current) return false
      setRecords((currentRecords) => currentRecords.filter((requestRecord) => requestRecord.id !== requestId))
      setConfirmation(kind === 'leave' ? 'Leave request cancelled.' : 'Overtime request cancelled.')
      return true
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : `Unable to cancel the ${kind === 'leave' ? 'leave' : 'overtime'} request. Please try again.`)
      return false
    } finally {
      setSaving(false)
    }
  }

  const cancelLeave = cancelRequest

  return { records, submit, decide, revoke: revokeRequest, revokeLeave, cancelRequest, cancelLeave, feedback, busy: saving || loading || Boolean(loadError), saving }
}
