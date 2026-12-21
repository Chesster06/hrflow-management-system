import { DataTable } from '../../components/pages/DataTable'
import { Building2, CheckCircle2, LockKeyhole, Pencil, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../api/Api'
import { departmentPermissionCategories, fixedSidebarPages } from '../../config/DepartmentPermissionCategories'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { DepartmentOption, EmployeeOption } from '../../data/Employees'
import type { PageKey } from '../../types/PageTypes'
import { ManagementConfirmation, ManagementDialog, ManagementError, useManagementAction } from './ManagementAction'

type PermissionProps = {
  employees: EmployeeOption[]
  departments: DepartmentOption[]
  pages: string[]
  readOnlyDepartmentId?: string
  onSaved: (department: DepartmentOption) => void
}

function pageLabel(key: PageKey) {
  return pageDefinitions[key].title
}

export function ManagePermissionsPage({ employees, departments, pages, readOnlyDepartmentId, onSaved }: PermissionProps) {
  const [dialog, setDialog] = useState<'add' | 'edit' | 'delete' | null>(null)
  const [departmentId, setDepartmentId] = useState('')
  const [permissions, setPermissions] = useState<string[]>([])
  const action = useManagementAction()

  const grantedDepartments = departments.filter(department => department.permissions?.length)
  const availableDepartments = departments.filter(department => !department.permissions?.length && department.id !== readOnlyDepartmentId)
  const selectedDepartment = departments.find(department => department.id === departmentId)
  const editablePages = new Set(pages)
  const selectedCount = permissions.filter(page => editablePages.has(page)).length

  const departmentMembers = (id: string) => employees.filter(employee => employee.departmentId === id)
  const open = (kind: 'add' | 'edit' | 'delete', department?: DepartmentOption) => {
    action.clearError()
    setDialog(kind)
    setDepartmentId(department?.id ?? '')
    setPermissions(department?.permissions ?? [])
  }
  const close = () => setDialog(null)

  const save = async () => {
    if (!selectedDepartment) return
    const saved = await api<DepartmentOption>('/departments/' + encodeURIComponent(selectedDepartment.id) + '/permissions', 'PUT', {
      permissions: dialog === 'delete' ? [] : permissions,
    })
    onSaved(saved)
    close()
  }

  return (
    <main className="page-content">
      <PageHeader {...pageDefinitions['manage-permissions']}
        title="Department Permissions"
        description="Choose which sidebar pages each department can access."
        actions={<button className="primary-button" type="button" onClick={() => open('add')} disabled={!availableDepartments.length}><Plus size={16} /> Add Permission</button>}
      />
      <PagePanel title="Department permissions" description="Every employee in a department inherits its assigned permissions. Administrators always have full access.">
        <div className="table-wrapper">
          <DataTable className="data-table permission-table">
            <thead><tr><th>Department</th><th>Employees</th><th>Visible sidebar pages</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {grantedDepartments.map(department => {
                const members = departmentMembers(department.id)
                return (
                  <tr key={department.id}>
                    <td><strong><Building2 size={14} /> {department.name} <small>({department.code})</small></strong></td>
                    <td>{members.length ? members.map(member => member.name).join(', ') : 'No non-admin employees'}</td>
                    <td>
                      <div className="permission-summary-list">
                        <div><strong>Always available</strong><span>{fixedSidebarPages.map(pageLabel).join(', ')}</span></div>
                        {departmentPermissionCategories.map(category => {
                          const assignedPages = category.pages.filter(page => department.permissions?.includes(page))
                          if (!assignedPages.length) return null
                          return <div key={category.name}><strong>{category.name}</strong><span>{assignedPages.map(pageLabel).join(', ')}</span></div>
                        })}
                      </div>
                    </td>
                    <td><span className="status-indicator status-indicator-success"><ShieldCheck size={15} /> Assigned</span></td>
                    <td>
                      {department.id === readOnlyDepartmentId ? <span>Admin only</span> : <div className="table-actions">
                        <button className="table-action" type="button" onClick={() => open('edit', department)} aria-label={`Edit ${department.name} permissions`} title="Edit permission"><Pencil size={15} /></button>
                        {department.permissions?.every(page => editablePages.has(page)) && (
                          <button className="table-action table-action-danger" type="button" onClick={() => open('delete', department)} aria-label={`Remove ${department.name} permissions`} title="Remove permissions"><Trash2 size={15} /></button>
                        )}
                      </div>}
                    </td>
                  </tr>
                )
              })}
              {!grantedDepartments.length && <tr><td className="table-empty-cell" colSpan={5}>{departments.length ? 'No department permissions have been granted.' : 'Add a department before assigning permissions.'}</td></tr>}
            </tbody>
          </DataTable>
        </div>
      </PagePanel>
      {(dialog === 'add' || dialog === 'edit') && (
        <ManagementDialog
          title={dialog === 'add' ? 'Add Department Permission' : 'Edit Department Permission'}
          description="Select the pages employees in this department can see in their sidebar."
          busy={action.busy}
          className="department-permission-dialog"
          onClose={close}
        >
          <form className="modal-form permission-form" onSubmit={event => { event.preventDefault(); action.run(save) }}>
            <div className="permission-toolbar">
              <label className="permission-department">
                Department
                <select className="form-input" required disabled={dialog === 'edit' || action.busy}
                  value={departmentId} onChange={event => setDepartmentId(event.target.value)}>
                  <option value="" disabled>Select department</option>
                  {(dialog === 'edit' ? grantedDepartments : availableDepartments).map(department => (
                    <option value={department.id} key={department.id}>{department.name} ({department.code})</option>
                  ))}
                </select>
              </label>
              <span role="status">{selectedCount} of {editablePages.size} optional pages selected</span>
            </div>
            <div className="permission-category-list" role="group" aria-label="Page access">
              <section className="permission-category permission-fixed" aria-labelledby="permission-fixed">
                <h3 id="permission-fixed"><LockKeyhole size={15} aria-hidden="true" />Always available</h3>
                <div className="permission-checkbox-grid">
                  {fixedSidebarPages.map(page => (
                    <div className="permission-fixed-page" key={page}>
                      <CheckCircle2 size={15} aria-hidden="true" />{pageLabel(page)}
                    </div>
                  ))}
                </div>
              </section>
              {departmentPermissionCategories.map(({ icon: CategoryIcon, name, pages: categoryPages }) => (
                <section key={name} className="permission-category" aria-label={name}>
                  <h3><CategoryIcon size={15} aria-hidden="true" />{name}
                    {categoryPages.every(page => !editablePages.has(page)) && <small>Admin only</small>}
                  </h3>
                  <div className="permission-checkbox-grid">
                    {categoryPages.map(page => (
                      <label className="permission-checkbox" key={page}>
                        <input type="checkbox" checked={permissions.includes(page)} disabled={action.busy || !editablePages.has(page)}
                          onChange={event => setPermissions(event.target.checked
                            ? [...permissions, page]
                            : permissions.filter(item => item !== page))} />
                        <span>{pageLabel(page)}</span>
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <ManagementError error={action.error} />
            <div className="form-actions">
              <button className="outline-button" type="button" disabled={action.busy} onClick={close}>Cancel</button>
              <button className="primary-button" type="submit" disabled={action.busy || !selectedDepartment || (dialog === 'add' && !permissions.length)}><Save size={16} /> Save permission</button>
            </div>
          </form>
        </ManagementDialog>
      )}
      {dialog === 'delete' && selectedDepartment && (
        <ManagementConfirmation title="Remove department permissions?" label="Remove permissions" icon={<Trash2 size={22} />} action={action} onClose={close} onConfirm={save}>
          All controlled sidebar pages will be hidden from employees in <strong>{selectedDepartment.name}</strong>.
        </ManagementConfirmation>
      )}
    </main>
  )
}
