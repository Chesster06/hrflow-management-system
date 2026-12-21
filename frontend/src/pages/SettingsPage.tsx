import { KeyRound, LogOut, Monitor, ShieldCheck, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../api/Api'
import { PageHeader } from '../components/pages/PageLayout'
import { pageDefinitions } from '../config/PageDefinitions'
import './SettingsPage.css'

type ActiveSession = {
  id: string
  current: boolean
  userAgent: string
  ip: string
  lastSeen: string
  expiresAt: string
}

const sessionTime = new Intl.DateTimeFormat('en-MY', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kuala_Lumpur',
})

function sessionLabel(session: ActiveSession) {
  const browser = session.current ? 'Current browser' : 'Other session'
  return session.ip ? `${browser} · ${session.ip}` : browser
}

export function SettingsPage({ onSignOut }: { onSignOut: () => void }) {
  const [sessions, setSessions] = useState<ActiveSession[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [dialog, setDialog] = useState<'password' | ActiveSession | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    setSessions(null)
    setLoadError('')
    api<ActiveSession[]>('/auth/sessions').then(
      (activeSessions) => { if (active) setSessions(activeSessions) },
      (error) => { if (active) setLoadError(error instanceof Error ? error.message : 'Unable to load sessions.') },
    )
    return () => { active = false }
  }, [refresh])

  useEffect(() => {
    const element = dialogRef.current
    if (!element) return
    element.showModal()
    return () => element.close()
  }, [dialog])

  function openDialog(action: 'password' | ActiveSession) {
    setNotice('')
    setError('')
    setDialog(action)
  }

  function closeDialog() {
    if (!saving) setDialog(null)
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const fields = new FormData(event.currentTarget)
    const currentPassword = String(fields.get('currentPassword') ?? '')
    const newPassword = String(fields.get('newPassword') ?? '')
    if (newPassword !== fields.get('confirmPassword')) {
      setError('The new passwords do not match.')
      return
    }

    setError('')
    setSaving(true)
    try {
      await api('/auth/password', 'POST', { currentPassword, newPassword })
      setDialog(null)
      setNotice('Password changed. All other sessions have been signed out.')
      setRefresh((refreshCount) => refreshCount + 1)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to change your password.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmLogout(session: ActiveSession) {
    if (saving) return
    if (session.current) {
      setDialog(null)
      onSignOut()
      return
    }

    setError('')
    setSaving(true)
    try {
      await api('/auth/sessions/' + encodeURIComponent(session.id), 'DELETE')
      setSessions((currentSessions) => currentSessions?.filter((activeSession) => activeSession.id !== session.id) ?? null)
      setDialog(null)
      setNotice('Session signed out.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to sign out this session.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="page-content settings-page">
      <PageHeader {...pageDefinitions.settings} />
      <div className="settings-grid">
        <section className="settings-panel settings-panel-wide" aria-labelledby="account-security-title">
          <div className="settings-panel-heading">
            <div className="settings-panel-icon"><ShieldCheck size={17} /></div>
            <div>
              <h2 id="account-security-title">Account security</h2>
              <p>Manage the security of your HRFlow account.</p>
            </div>
          </div>
          <div className="settings-security-list">
            <div className="settings-security-row">
              <KeyRound size={17} />
              <div><strong>Password</strong><small>Use 10 to 128 characters.</small></div>
              <button className="outline-button" type="button" onClick={() => openDialog('password')}>Change password</button>
            </div>
          </div>
        </section>

        {notice && <p className="settings-password-message settings-password-message-success" role="status">{notice}</p>}

        <section className="settings-panel settings-panel-wide" aria-labelledby="active-sessions-title">
          <div className="settings-panel-heading">
            <div className="settings-panel-icon"><Monitor size={17} /></div>
            <div>
              <h2 id="active-sessions-title">Active sessions</h2>
              <p>Review where you’re signed in. Times are shown in Malaysia time (MYT).</p>
            </div>
          </div>
          <div className="settings-security-list">
            {loadError ? (
              <div className="settings-security-row">
                <div className="settings-password-message-error" role="alert">{loadError}</div>
                <button className="outline-button" type="button" onClick={() => setRefresh((refreshCount) => refreshCount + 1)}>Retry</button>
              </div>
            ) : !sessions || sessions.length === 0 ? (
              <div className="settings-security-row settings-security-row-empty" role="status">
                <strong>{sessions ? 'No active sessions' : 'Loading sessions…'}</strong>
              </div>
            ) : sessions.map((session) => {
              const logoutLabel = session.current ? 'Log out current device' : 'Log out session ' + (session.ip || session.userAgent)
              return (
                <div className="settings-security-row" key={session.id}>
                  <Monitor size={17} />
                  <div>
                    <strong>{sessionLabel(session)}</strong>
                    {session.userAgent && <small>{session.userAgent}</small>}
                    <small>Last seen {sessionTime.format(new Date(session.lastSeen))} · Expires {sessionTime.format(new Date(session.expiresAt))}</small>
                  </div>
                  <button className="settings-session-logout" type="button" aria-label={logoutLabel} title={logoutLabel} onClick={() => openDialog(session)}>
                    <LogOut size={15} />
                  </button>
                  {session.current && <span className="settings-security-badge settings-security-badge-active">Current</span>}
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {dialog && (
        <dialog className="modal-overlay settings-dialog" ref={dialogRef} aria-labelledby="settings-dialog-title"
          onCancel={(event) => { event.preventDefault(); closeDialog() }}
          onClick={(event) => { if (event.target === event.currentTarget) closeDialog() }}>
          {dialog === 'password' ? (
            <section className="modal-card settings-password-card">
              <div className="modal-header">
                <div>
                  <span className="eyebrow">ACCOUNT SECURITY</span>
                  <h2 id="settings-dialog-title">Change password</h2>
                  <p>Choose a password with 10 to 128 characters. Changing it signs you out of all other sessions.</p>
                </div>
                <button className="modal-close" type="button" aria-label="Close change password" disabled={saving} onClick={closeDialog}><X size={18} /></button>
              </div>
              <form className="form-grid form-grid-single modal-form" onSubmit={changePassword} aria-busy={saving}>
                <label className="form-field">
                  <span>Current password</span>
                  <input className="form-input" type="password" name="currentPassword" autoComplete="current-password" required maxLength={128} readOnly={saving} />
                </label>
                <label className="form-field">
                  <span>New password</span>
                  <input className="form-input" type="password" name="newPassword" autoComplete="new-password" required minLength={10} maxLength={128} readOnly={saving} />
                </label>
                <label className="form-field">
                  <span>Confirm new password</span>
                  <input className="form-input" type="password" name="confirmPassword" autoComplete="new-password" required minLength={10} maxLength={128} readOnly={saving} />
                </label>
                {error && <p className="settings-password-message settings-password-message-error" role="alert">{error}</p>}
                <div className="form-actions">
                  <button className="outline-button" type="button" disabled={saving} onClick={closeDialog}>Cancel</button>
                  <button className="primary-button" type="submit" disabled={saving}><KeyRound size={16} /> {saving ? 'Changing…' : 'Change password'}</button>
                </div>
              </form>
            </section>
          ) : (
            <section className="modal-card settings-logout-confirmation-card">
              <div className="modal-header">
                <h2 id="settings-dialog-title">{dialog.current ? 'Log out this device?' : 'Log out this session?'}</h2>
                <p>{dialog.current ? 'You will be returned to the login screen on this browser.' : sessionLabel(dialog) + ' · ' + dialog.userAgent}</p>
                <button className="modal-close" type="button" aria-label="Close logout confirmation" disabled={saving} onClick={closeDialog}><X size={18} /></button>
              </div>
              {error && <p className="settings-password-message settings-password-message-error" role="alert">{error}</p>}
              <div className="modal-actions settings-logout-actions">
                <button className="outline-button" type="button" disabled={saving} onClick={closeDialog}>Cancel</button>
                <button className="danger-button" type="button" disabled={saving} onClick={() => confirmLogout(dialog)}>
                  <LogOut size={16} /> {saving ? 'Logging out…' : 'Confirm logout'}
                </button>
              </div>
            </section>
          )}
        </dialog>
      )}
    </main>
  )
}
