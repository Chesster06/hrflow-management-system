import { X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { errorMessage } from '../../api/Api'

export function useManagementAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (action: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (reason) {
      setError(errorMessage(reason, 'The action failed. Try again.'))
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, run, clearError: () => setError('') }
}

export function ManagementError({ error }: { error: string }) {
  if (!error) return null
  return <p role="alert" className="form-field-full form-helper-warning">{error}</p>
}


export type ManagementAction = ReturnType<typeof useManagementAction>

type DialogProps = {
  title: string
  description: string
  onClose: () => void
  busy: boolean
  className?: string
  children: ReactNode
}

export function ManagementDialog({ title, description, onClose, busy, className = '', children }: DialogProps) {
  return (
    <div className="modal-overlay" role="presentation" onMouseDown={event => {
      if (!busy && event.target === event.currentTarget) onClose()
    }}>
      <section className={`modal-card ${className}`.trim()} role="dialog" aria-modal="true"
        aria-labelledby="management-dialog-title" aria-describedby="management-dialog-description">
        <div className="modal-header">
          <div>
            <span className="eyebrow">MANAGEMENT</span>
            <h2 id="management-dialog-title">{title}</h2>
            <p id="management-dialog-description">{description}</p>
          </div>
          <button type="button" className="modal-close" aria-label="Close" disabled={busy} onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </section>
    </div>
  )
}

type ConfirmationProps = {
  action: ManagementAction
  onClose: () => void
  onConfirm: () => Promise<void>
  title: string
  label: string
  icon?: ReactNode
  children: ReactNode
  danger?: boolean
}

export function ManagementConfirmation({ action, onClose, onConfirm, title, label, icon, children, danger = true }: ConfirmationProps) {
  return (
    <div className="modal-overlay" role="presentation" onMouseDown={event => {
      if (!action.busy && event.target === event.currentTarget) onClose()
    }}>
      <section className="modal-card delete-confirmation-card" role="dialog" aria-modal="true" aria-labelledby="management-confirm-title">
        {icon && <div className="delete-confirmation-icon">{icon}</div>}
        <h2 id="management-confirm-title">{title}</h2>
        <p>{children}</p>
        <ManagementError error={action.error} />
        <div className="modal-actions">
          <button className="outline-button" type="button" disabled={action.busy} onClick={onClose}>Cancel</button>
          <button className={danger ? 'danger-button' : 'primary-button'} type="button" disabled={action.busy}
            onClick={() => action.run(onConfirm)}>{label}</button>
        </div>
      </section>
    </div>
  )
}
