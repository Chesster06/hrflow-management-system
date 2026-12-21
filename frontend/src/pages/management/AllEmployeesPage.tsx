import { DataTable } from '../../components/pages/DataTable'
import { KeyRound, Pencil, Search, Trash2, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../../api/Api'
import { PageHeader, PagePanel, SummaryCard } from '../../components/pages/PageLayout'
import { EmptyState } from '../../components/pages/EmptyState'
import { StatusIndicator } from '../../components/pages/StatusIndicator'
import { pageDefinitions } from '../../config/PageDefinitions'
import { accessStatus, type DepartmentOption } from '../../data/Employees'
import type { Employee } from '../../types/EmployeeTypes'
import { EmployeeForm, PasswordField } from './AddEmployeePage'
import { ManagementConfirmation, ManagementDialog, ManagementError, useManagementAction } from './ManagementAction'

type AllEmployeesPageProps = {
  employees: Employee[]
  departments: DepartmentOption[]
  viewer: Employee
  onAddEmployee?: () => void
  onSaved: (employee: Employee) => void
  onDeleted: (id: string) => void
}

type EmployeeDialog = { kind: 'edit' | 'reset' | 'delete'; employee: Employee }
type DirectoryStatus = 'all' | 'active' | 'pending' | 'revoked'

export function AllEmployeesPage({ employees, departments, viewer, onAddEmployee, onSaved, onDeleted }: AllEmployeesPageProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<DirectoryStatus>('all')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [dialog, setDialog] = useState<EmployeeDialog | null>(null)
  const [message, setMessage] = useState('')
  const action = useManagementAction()
  const selected = dialog?.employee
  const visibleEmployees = employees.filter(person =>
    [person.id, person.name, person.email, person.department, person.position].join(' ').toLowerCase().includes(searchTerm.trim().toLowerCase())
    && (departmentFilter === 'all' || person.departmentId === departmentFilter)
    && (statusFilter === 'all' || accessStatus(person) === statusFilter)
  )
  const activeEmployeeCount = employees.filter(person => accessStatus(person) === 'active').length
  const editableDepartments = new Set(departments.filter(team => team.canManageMembers).map(team => team.id))
  const canManage = (person: Employee) => viewer.role === 'admin' ||
    (person.role !== 'admin' && person.id !== viewer.id && editableDepartments.has(person.departmentId ?? ''))

  const open = (kind: EmployeeDialog['kind'], employee: Employee) => {
    setMessage('')
    action.clearError()
    setDialog({ kind, employee })
  }
  const close = () => setDialog(null)
  const saved = (employee: Employee) => {
    onSaved(employee)
    close()
  }

  const resetPassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selected) return
    const password = new FormData(event.currentTarget).get('password')
    action.run(async () => {
      await api('/employees/' + encodeURIComponent(selected.id) + '/reset-password', 'POST', { password })
      setMessage('Password reset for ' + selected.name + '. All previous sessions have ended.')
      close()
    })
  }

  const deleteSelectedEmployee = async () => {
    if (!selected) return
    await api('/employees/' + encodeURIComponent(selected.id), 'DELETE')
    onDeleted(selected.id)
    close()
  }

  return (
    <main className="page-content">
      <PageHeader {...pageDefinitions['all-employees']}
        actions={onAddEmployee && <button className="primary-button" type="button" onClick={onAddEmployee}><UserPlus size={16} /> Add employee</button>} />

      <div className="summary-grid">
        <SummaryCard label="Total employees" value={String(employees.length)} detail="All employee profiles" />
        <SummaryCard label="Active employees" value={String(activeEmployeeCount)} detail="Currently working" />
        <SummaryCard label="Departments" value={String(departments.length)} detail="All departments" />
      </div>

      {message && <div className="info-note" role="status">{message}</div>}
      <PagePanel title="Employee directory" description="Search and review employee profiles.">
        <div className="filter-bar">
          <label className="filter-field">
            <span>Search employee</span>
            <input className="form-input" type="search" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Name, ID or department" />
          </label>
          <label className="filter-field">
            <span>Department</span>
            <select className="form-input" value={departmentFilter} onChange={event => setDepartmentFilter(event.target.value)}>
              <option value="all">All departments</option>
              {departments.map(department => <option key={department.id} value={department.id}>{department.name}</option>)}
            </select>
          </label>
          <label className="filter-field">
            <span>Access status</span>
            <select className="form-input" value={statusFilter} onChange={event => setStatusFilter(event.target.value as DirectoryStatus)}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="revoked">Revoked</option>
            </select>
          </label>
          <button className="outline-button filter-button" type="button"
            disabled={!searchTerm && departmentFilter === 'all' && statusFilter === 'all'}
            onClick={() => { setSearchTerm(''); setDepartmentFilter('all'); setStatusFilter('all') }}>
            <Search size={16} /> Clear filters
          </button>
        </div>
        <p className="filter-result-count" role="status">Showing {visibleEmployees.length} of {employees.length} employees</p>
        <div className="table-wrapper">
          <DataTable className="data-table employee-directory-table">
            <thead><tr><th>Employee ID</th><th>Employee</th><th>Department</th><th>Position</th><th>Employment</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {visibleEmployees.map(person => (
                <tr key={person.id}>
                  <td>{person.id}</td>
                  <td><strong>{person.name}</strong></td>
                  <td>{person.department}</td>
                  <td>{person.position}</td>
                  <td>{person.employmentType}</td>
                  <td><StatusIndicator status={accessStatus(person)} /></td>
                  <td>
                    {canManage(person) ? <div className="table-actions">
                      <button className="table-action" type="button" onClick={() => open('edit', person)} aria-label={`Edit ${person.name}`} title="Edit employee"><Pencil size={15} /></button>
                      {person.role !== 'admin' && <>
                        <button className="table-action" type="button" onClick={() => open('reset', person)}
                          aria-label={`Reset password for ${person.name}`} title="Reset password"><KeyRound size={15} /></button>
                        <button className="table-action table-action-danger" type="button"
                          onClick={() => open('delete', person)} aria-label={`Delete ${person.name}`} title="Delete employee">
                          <Trash2 size={15} />
                        </button>
                      </>}
                    </div> : <span>View only</span>}
                  </td>
                </tr>
              ))}
              {!visibleEmployees.length && <tr><td className="table-empty-cell" colSpan={7}>
                <EmptyState title="No employees found" description="Try a different search term or clear the filter." />
              </td></tr>}
            </tbody>
          </DataTable>
        </div>
      </PagePanel>

      {dialog?.kind === 'edit' && (
        <ManagementDialog title="Edit Employee" description="Update employee information." busy={action.busy} onClose={close}>
          <EmployeeForm employees={employees} departments={departments} employee={selected} onSaved={saved} onCancel={close} action={action} />
        </ManagementDialog>
      )}
      {dialog?.kind === 'reset' && (
        <ManagementDialog title="Reset password" description={`This will sign ${selected?.name} out of all devices.`} busy={action.busy} onClose={close}>
          <form className="form-grid form-grid-single modal-form" onSubmit={resetPassword}>
            <PasswordField label="New password" />
            <ManagementError error={action.error} />
            <div className="form-actions">
              <button className="outline-button" type="button" disabled={action.busy} onClick={close}>Cancel</button>
              <button className="primary-button" type="submit" disabled={action.busy}><KeyRound size={16} /> Reset password</button>
            </div>
          </form>
        </ManagementDialog>
      )}
      {dialog?.kind === 'delete' && selected && (
        <ManagementConfirmation title="Delete employee?" label="Delete employee"
          action={action} onClose={close} onConfirm={deleteSelectedEmployee}>
          Permanently delete <strong>{selected.name}</strong>? This will remove the employee account and related records. This action cannot be undone.
        </ManagementConfirmation>
      )}
    </main>
  )
}
