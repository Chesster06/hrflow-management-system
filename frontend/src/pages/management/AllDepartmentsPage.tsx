import { Building2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../api/Api'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { Department, EmployeeOption } from '../../data/Employees'
import { DepartmentForm } from './CreateDepartmentPage'
import { ManagementConfirmation, ManagementDialog, useManagementAction } from './ManagementAction'

type DepartmentProps = {
  employees: EmployeeOption[]
  canCreate: boolean
  departments: Department[]
  onSaved: (department: Department) => void
  onDeleted: (id: string) => void
}

type DepartmentDialog = { kind: 'add' } | { kind: 'edit' | 'delete'; department: Department }

export function AllDepartmentsPage({ employees, departments, canCreate, onSaved, onDeleted }: DepartmentProps) {
  const [dialog, setDialog] = useState<DepartmentDialog | null>(null)
  const action = useManagementAction()
  const open = (next: DepartmentDialog) => {
    action.clearError()
    setDialog(next)
  }
  const close = () => setDialog(null)
  const saved = (department: Department) => {
    onSaved(department)
    close()
  }
  const confirmDelete = async () => {
    if (dialog?.kind !== 'delete') return
    await api('/departments/' + encodeURIComponent(dialog.department.id), 'DELETE')
    onDeleted(dialog.department.id)
    close()
  }

  return (
    <main className="page-content">
      <PageHeader {...pageDefinitions['all-departments']}
        actions={canCreate && <button className="primary-button" type="button" onClick={() => open({ kind: 'add' })}><Plus size={16} /> Add department</button>} />
      <PagePanel title="All Departments" description="Manage departments assigned to employees.">
        <div className="department-list">
          {departments.map(department => (
            <div className="department-row" key={department.id}>
              <div className="department-details"><Building2 size={16} /><strong>{department.name}</strong><span>{department.code}</span></div>
              <div className="table-actions">
                <button className="table-action" type="button" onClick={() => open({ kind: 'edit', department })}
                  aria-label={`Edit ${department.name}`} title="Edit department"><Pencil size={15} /></button>
                <button className="table-action table-action-danger" type="button" onClick={() => open({ kind: 'delete', department })}
                  aria-label={`Delete ${department.name}`} title="Delete department"><Trash2 size={15} /></button>
              </div>
            </div>
          ))}
          {!departments.length && <p className="department-empty-state">No departments have been added yet.</p>}
        </div>
      </PagePanel>

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <ManagementDialog title={dialog.kind === 'add' ? 'Add Department' : 'Edit Department'} busy={action.busy} onClose={close}
          description={dialog.kind === 'add' ? 'Create a department for your organization.' : 'Update department details.'}>
          <DepartmentForm employees={employees} department={dialog.kind === 'edit' ? dialog.department : undefined}
            action={action} onSaved={saved} onCancel={close} />
        </ManagementDialog>
      )}
      {dialog?.kind === 'delete' && (
        <ManagementConfirmation title="Delete department?" label="Delete department" icon={<Trash2 size={22} />}
          action={action} onClose={close} onConfirm={confirmDelete}>
          Are you sure you want to delete <strong>{dialog.department.name}</strong>?
        </ManagementConfirmation>
      )}
    </main>
  )
}
