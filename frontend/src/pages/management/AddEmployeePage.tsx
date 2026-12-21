import { Check, Copy, Eye, EyeOff, RefreshCw, Save } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../../api/Api'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { DepartmentOption, EmployeeOption } from '../../data/Employees'
import type { Employee } from '../../types/EmployeeTypes'
import { ManagementError, useManagementAction, type ManagementAction } from './ManagementAction'

type EmployeeFormProps = {
  employees: EmployeeOption[]
  departments: DepartmentOption[]
  onSaved: (employee: Employee) => void
}

export function AddEmployeePage({ message, ...props }: EmployeeFormProps & { message: string }) {
  const action = useManagementAction()
  return (
    <main className="page-content">
      <PageHeader {...pageDefinitions['add-employee']} />
      {message && <div className="info-note" role="status">{message}</div>}
      <div className="page-columns page-columns-single">
        <PagePanel title="Employee details" description="Fill in the employee information below.">
          <EmployeeForm {...props} action={action} />
        </PagePanel>
      </div>
    </main>
  )
}

function createEmployeePassword() {
  const randomValues = new Uint8Array(12)
  crypto.getRandomValues(randomValues)
  const randomPart = Array.from(randomValues, value => value.toString(36).padStart(2, '0')).join('').slice(0, 16)
  return `HRFlow-${randomPart}-Employee!`
}

export function PasswordField({ label, allowGenerate = false }: { label: string; allowGenerate?: boolean }) {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [copied, setCopied] = useState(false)

  const generatePassword = () => {
    setPassword(createEmployeePassword())
    setCopied(false)
    setShowPassword(true)
  }

  const copyPassword = async () => {
    if (!password) return
    await navigator.clipboard.writeText(password)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="form-field password-field">
      <span>{label}</span>
      <div className="password-input-row">
        <input className="form-input" type={showPassword ? 'text' : 'password'} name="password" autoComplete="new-password"
          minLength={10} maxLength={128} placeholder="At least 10 characters" value={password}
          onChange={event => { setPassword(event.target.value); setCopied(false) }} required />
        <button className="password-icon-button" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
          title={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(current => !current)}>
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {allowGenerate && (
        <div className="password-actions">
          <button className="password-action-button" type="button" onClick={generatePassword}>
            <RefreshCw size={14} /> Generate password
          </button>
          <button className="password-action-button" type="button" disabled={!password} onClick={copyPassword}>
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy password'}
          </button>
          <small className="form-helper">Use the generated password or enter one manually.</small>
        </div>
      )}
    </div>
  )
}

type FormProps = EmployeeFormProps & {
  employee?: Employee
  action: ManagementAction
  onCancel?: () => void
}

export function EmployeeForm({ employees, departments, employee, action, onSaved, onCancel }: FormProps) {
  const [employmentType, setEmploymentType] = useState<string>(employee?.employmentType ?? 'Permanent')
  const [startDate, setStartDate] = useState(employee?.startDate ?? '')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const details = {
      name: String(fields.get('name')).trim(),
      email: String(fields.get('email')).trim(),
      phone: String(fields.get('phone')).trim(),
      nationality: String(fields.get('nationality')).trim(),
      departmentId: String(fields.get('departmentId')),
      position: String(fields.get('position')).trim(),
      workLocation: String(fields.get('workLocation')).trim(),
      workSchedule: String(fields.get('workSchedule')).trim(),
      managerId: fields.get('managerId') || null,
      employmentType,
      startDate,
      endDate: fields.get('endDate') || '',
    }
    action.run(async () => {
      if (!employee) {
        onSaved(await api<Employee>('/employees', 'POST', { ...details, id: fields.get('id'), password: fields.get('password') }))
        return
      }

      // Send only edited fields so unrelated profile changes survive a concurrent save.
      const changes = Object.entries(details).filter(([key, value]) => (value ?? '') !== (employee[key as keyof Employee] ?? ''))
      if (!changes.length) return onCancel?.()
      const path = '/employees/' + encodeURIComponent(employee.id)
      onSaved(await api<Employee>(path, 'PATCH', Object.fromEntries(changes)))
    })
  }

  return (
    <form className={employee ? 'form-grid modal-form' : 'form-grid'} onSubmit={handleSubmit} autoComplete="off">
      <label className="form-field">
        <span>Full name</span>
        <input className="form-input" name="name" defaultValue={employee?.name} placeholder="Enter full name" maxLength={120} required />
      </label>
      <label className="form-field">
        <span>Employee ID</span>
        <input className="form-input" name="id" defaultValue={employee?.id} readOnly={!!employee} placeholder="e.g. EMP-001"
          maxLength={32} pattern="[a-zA-Z0-9_\-]+" title="Letters, numbers, underscores or hyphens" required />
      </label>
      <label className="form-field">
        <span>Work email</span>
        <input className="form-input" name="email" type="email" defaultValue={employee?.email} placeholder="employee@company.com" maxLength={254} required />
      </label>
      <label className="form-field">
        <span>Phone number</span>
        <input className="form-input" name="phone" type="tel" defaultValue={employee?.phone} maxLength={40} placeholder="+60 12 345 6789" required={!employee} />
      </label>
      <label className="form-field">
        <span>Department</span>
        <select className="form-input" name="departmentId" defaultValue={employee?.departmentId ?? ''} required>
          <option value="" disabled>Select department</option>
          {departments.map(department => (
            <option key={department.id} value={department.id} disabled={!department.canManageMembers}>
              {department.name}{!department.canManageMembers && ' (Admin required)'}
            </option>
          ))}
        </select>
      </label>
      <label className="form-field">
        <span>Job position</span>
        <input className="form-input" name="position" defaultValue={employee?.position} placeholder="Enter job position" maxLength={120} required />
      </label>
      <label className="form-field">
        <span>Join date</span>
        <input className="form-input" type="date" value={startDate} onChange={event => setStartDate(event.target.value)}
          required={!employee || !!employee.startDate || employmentType !== 'Permanent'} />
      </label>
      <label className="form-field">
        <span>Employment type</span>
        <select className="form-input" value={employmentType} disabled={employee?.role === 'admin'} onChange={event => setEmploymentType(event.target.value)}>
          <option>Permanent</option>
          <option>Contract</option>
          <option>Intern</option>
        </select>
      </label>
      {employmentType !== 'Permanent' && (
        <label className="form-field form-field-full">
          <span>End date</span>
          <input className="form-input" name="endDate" type="date" defaultValue={employee?.endDate} min={startDate} required />
          <small className="form-helper">Employee access is revoked automatically after this date.</small>
        </label>
      )}
      <label className="form-field">
        <span>Reporting manager</span>
        <select className="form-input" name="managerId" defaultValue={employee?.managerId ?? ''}>
          <option value="">No manager assigned</option>
          {employees.filter(person => person.id !== employee?.id).map(person => (
            <option key={person.id} value={person.id}>{person.name} ({person.id})</option>
          ))}
        </select>
      </label>
      <label className="form-field">
        <span>Nationality</span>
        <input className="form-input" name="nationality" defaultValue={employee?.nationality} maxLength={100} />
      </label>
      <label className="form-field">
        <span>Work location</span>
        <input className="form-input" name="workLocation" defaultValue={employee?.workLocation} maxLength={120} />
      </label>
      <label className="form-field">
        <span>Work schedule</span>
        <input className="form-input" name="workSchedule" defaultValue={employee?.workSchedule} maxLength={120} />
      </label>
      {!employee && <PasswordField label="Initial password" allowGenerate />}
      <ManagementError error={action.error} />
      <div className="form-actions">
        {onCancel && <button className="outline-button" type="button" onClick={onCancel} disabled={action.busy}>Cancel</button>}
        <button className="primary-button" type="submit" disabled={action.busy}><Save size={16} /> {employee ? 'Save changes' : 'Save employee'}</button>
      </div>
    </form>
  )
}
