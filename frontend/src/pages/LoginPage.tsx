import { BriefcaseBusiness, Building2, CircleHelp, IdCard, KeyRound, LockKeyhole, Mail, UserRound, type LucideIcon } from 'lucide-react'
import { useState, type ComponentProps, type FormEvent } from 'react'
import { api, errorMessage, type Session } from '../api/Api'
import { BrandLogo } from '../components/layout/BrandLogo'
import './LoginPage.css'

type LoginPageProps = {
  setupRequired: boolean
  onLogin: (session: Session) => void
}

type LoginFieldProps = ComponentProps<'input'> & {
  name: string
  label: string
  icon: LucideIcon
  hint?: string
}

function LoginField({ name, label, icon: Icon, hint, ...input }: LoginFieldProps) {
  const hintId = hint ? name + '-help' : undefined
  return (
    <div className="login-field">
      <span className="login-addon"><Icon size={15} aria-hidden="true" /></span>
      <input className="form-input" name={name} aria-label={label} placeholder={label} aria-describedby={hintId} required {...input} />
      {hint && (
        <>
          <button className="login-help-icon" type="button" aria-label={label + ' help'} aria-describedby={hintId}>
            <CircleHelp size={15} />
          </button>
          <span className="login-tooltip" id={hintId} role="tooltip">{hint}</span>
        </>
      )}
    </div>
  )
}

export function LoginPage({ setupRequired, onLogin }: LoginPageProps) {
  const [showResetHelp, setShowResetHelp] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const fields = new FormData(event.currentTarget)
    const getFieldValue = (fieldName: string) => String(fields.get(fieldName) ?? '').trim()
    const employeeId = getFieldValue('employeeId')
    const email = getFieldValue('email').toLowerCase()
    const password = String(fields.get('password') ?? '')
    setError('')
    setSubmitting(true)
    try {
      const session = setupRequired
        ? await api<Session>('/auth/setup', 'POST', {
            setupCode: getFieldValue('setupCode'),
            id: getFieldValue('id'),
            name: getFieldValue('name'),
            department: getFieldValue('department'),
            position: getFieldValue('position'),
            email,
            password,
          })
        : await api<Session>('/auth/login', 'POST', { employeeId, password, remember: fields.has('remember') })

      if (!session.employee) throw new Error('Unable to start a session. Reload the page and try again.')
      onLogin(session)
    } catch (reason) {
      setError(errorMessage(reason, 'Unable to sign in. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-brand">
        <BrandLogo />
        <div className="brand-copy">
          <span className="brand-name">HR<span>Flow</span></span>
          <span className="brand-caption">Management system</span>
        </div>
      </div>
      <section className="login-card" aria-labelledby="login-title">
        <h1 id="login-title">{setupRequired ? 'Create first administrator' : showResetHelp ? 'Reset password' : 'Login Form'}</h1>
        {showResetHelp && !setupRequired ? (
          <div className="login-reset-help">
            <p className="login-intro">Contact your HRFlow administrator to verify your identity and reset your password. After signing in, choose a new password in Settings.</p>
            <button className="login-back" type="button" onClick={() => setShowResetHelp(false)}>Back to login</button>
          </div>
        ) : (
          <form onSubmit={submit} aria-busy={submitting}>
            {setupRequired && (
              <>
                <p className="login-intro">Enter the setup code shown in the HRFlow server terminal and your details to create the first administrator account.</p>
                <LoginField name="setupCode" type="password" label="Setup code" icon={KeyRound} autoComplete="one-time-code" maxLength={128} />
                <LoginField name="id" label="Employee ID" icon={IdCard} autoComplete="off" autoCapitalize="none" maxLength={32}
                  pattern={'[a-zA-Z0-9_\\-]+'} hint="Use up to 32 letters, numbers, hyphens or underscores." />
                <LoginField name="name" label="Full name" icon={UserRound} autoComplete="name" maxLength={120} />
                <LoginField name="department" label="Department (optional)" icon={Building2} autoComplete="off" maxLength={120}
                  required={false} hint="Leave blank to create an administrator without a department." />
                <LoginField name="position" label="Position" icon={BriefcaseBusiness} autoComplete="organization-title" maxLength={120} />
              </>
            )}
            {setupRequired ? (
              <LoginField name="email" type="email" label="Work email" icon={Mail} autoComplete="email" maxLength={254}
                autoCapitalize="none" spellCheck={false} hint="Use the work email address for this administrator account." />
            ) : (
              <LoginField name="employeeId" label="Employee ID" icon={IdCard} autoComplete="username" maxLength={32}
                autoCapitalize="characters" spellCheck={false} pattern="[a-zA-Z0-9_\-]+" hint="Use the employee ID assigned by HRFlow." />
            )}
            <LoginField name="password" type="password" label="Password" icon={LockKeyhole}
              autoComplete={setupRequired ? 'new-password' : 'current-password'} minLength={10} maxLength={128}
              hint="Use a password with 10 to 128 characters." />
            <button className="primary-button login-submit" type="submit" disabled={submitting}>
              <LockKeyhole size={16} />
              {setupRequired ? (submitting ? 'Creating account…' : 'Create administrator') : (submitting ? 'Signing in…' : 'Log in')}
            </button>
            {error && <p className="login-feedback login-feedback-error" role="alert">{error}</p>}
            {!setupRequired && (
              <div className="login-options">
                <label className="login-remember"><input type="checkbox" name="remember" /> Remember me</label>
                <button type="button" className="login-help" disabled={submitting} onClick={() => { setError(''); setShowResetHelp(true) }}>
                  Forgot password?
                </button>
              </div>
            )}
          </form>
        )}
      </section>
      <footer>© {new Date().getFullYear()} HRFlow. All rights reserved.</footer>
    </main>
  )
}
