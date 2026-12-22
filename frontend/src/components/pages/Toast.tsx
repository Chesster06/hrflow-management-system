import { X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

type ToastProps = {
  children: ReactNode
  tone?: 'error' | 'success' | 'info'
  role?: 'alert' | 'status'
  action?: ReactNode
  autoDismiss?: boolean
}

export function Toast({ children, tone = 'info', role = 'status', action, autoDismiss = true }: ToastProps) {
  const [closing, setClosing] = useState(false)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (!autoDismiss) return
    const timeout = window.setTimeout(() => setClosing(true), 5000)
    return () => window.clearTimeout(timeout)
  }, [autoDismiss])

  useEffect(() => {
    if (!closing) return
    const timeout = window.setTimeout(() => setVisible(false), 240)
    return () => window.clearTimeout(timeout)
  }, [closing])

  if (!visible) return null
  return (
    <div className={`app-toast app-toast-${tone}${closing ? ' app-toast-closing' : ''}`} role={role} aria-live={role === 'alert' ? 'assertive' : 'polite'}>
      <span>{children}</span>
      {action}
      <button type="button" className="app-toast-dismiss" aria-label="Dismiss notification" onClick={() => setClosing(true)}><X size={16} /></button>
    </div>
  )
}
