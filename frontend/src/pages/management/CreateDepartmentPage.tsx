import { Save } from 'lucide-react'
import type { FormEvent } from 'react'
import { api } from '../../api/Api'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { Department, EmployeeOption } from '../../data/Employees'
import { ManagementError, useManagementAction, type ManagementAction } from './ManagementAction'

type DepartmentProps = {
  employees: EmployeeOption[]
  onSaved: (department: Department) => void
}

export function CreateDepartmentPage({ message, ...props }: DepartmentProps & { message: string }) {
  const action = useManagementAction()
  return (
    <main className="page-content">
      <PageHeader {...pageDefinitions['create-department']} />
      {message && <div className="info-note" role="status">{message}</div>}
      <div className="page-columns page-columns-single">
        <PagePanel title="New department" description="Create a department for your organization.">
          <DepartmentForm {...props} action={action} />
        </PagePanel>
      </div>
    </main>
  )
}

type FormProps = DepartmentProps & {
  department?: Department
  action: ManagementAction
  onCancel?: () => void
}

export function DepartmentForm({ employees, department, action, onSaved, onCancel }: FormProps) {
  const saveDepartment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const details = {
      name: fields.get('name'),
      code: fields.get('code'),
      headId: fields.get('headId') || null,
      description: fields.get('description'),
    }
    action.run(async () => {
      const path = department ? '/departments/' + encodeURIComponent(department.id) : '/departments'
      onSaved(await api<Department>(path, department ? 'PATCH' : 'POST', details))
    })
  }

  return (
    <form className={`form-grid form-grid-single${onCancel ? ' modal-form' : ''}`} onSubmit={saveDepartment}>
      <label className="form-field">
        <span>Department name</span>
        <input className="form-input" name="name" defaultValue={department?.name} placeholder="Enter department name" maxLength={120} required />
      </label>
      <label className="form-field">
        <span>Department code</span>
        <input className="form-input" name="code" defaultValue={department?.code} placeholder="Enter department code" maxLength={12} required />
      </label>
      <label className="form-field">
        <span>Department head</span>
        <select className="form-input" name="headId" defaultValue={department?.headId ?? ''}>
          <option value="">No head assigned</option>
          {employees.map(person => <option key={person.id} value={person.id}>{person.name} ({person.id})</option>)}
        </select>
      </label>
      <label className="form-field">
        <span>Description</span>
        <textarea className="form-input form-textarea" name="description" defaultValue={department?.description} placeholder="Short description" maxLength={1000} />
      </label>
      <ManagementError error={action.error} />
      <div className="form-actions">
        {onCancel && <button className="outline-button" type="button" disabled={action.busy} onClick={onCancel}>Cancel</button>}
        <button className="primary-button" type="submit" disabled={action.busy}><Save size={16} /> Save department</button>
      </div>
    </form>
  )
}
