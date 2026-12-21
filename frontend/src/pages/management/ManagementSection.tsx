import { useEffect, useState } from 'react'
import { api } from '../../api/Api'
import { PageHeader } from '../../components/pages/PageLayout'
import { LoadingState } from '../../components/pages/LoadingState'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { Department, DepartmentOption, EmployeeOption } from '../../data/Employees'
import type { Employee } from '../../types/EmployeeTypes'
import type { ManagementPageKey, PageKey } from '../../types/PageTypes'
import { AddEmployeePage } from './AddEmployeePage'
import { AllDepartmentsPage } from './AllDepartmentsPage'
import { AllEmployeesPage } from './AllEmployeesPage'
import { AuditTrailPage } from './AuditTrailPage'
import { CreateDepartmentPage } from './CreateDepartmentPage'
import { ManagePermissionsPage } from './ManagePermissionsPage'
import { ManagementError } from './ManagementAction'

type ManagementProps = {
  page: ManagementPageKey
  employee: Employee
  allowedPages: PageKey[]
  onNavigate: (page: PageKey) => void
  onEmployeeUpdated: (employee: Employee) => void
}

export function ManagementSection(props: ManagementProps) {
  if (props.page === 'audit-trail') return <AuditTrailPage />
  return <Directory key={props.page} {...props} />
}

type DirectoryOptions = { people: EmployeeOption[]; departments: DepartmentOption[] }

function Directory({ page, employee, allowedPages, onNavigate, onEmployeeUpdated }: ManagementProps) {
  const [options, setOptions] = useState<DirectoryOptions | null>(null)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [permissions, setPermissions] = useState<string[]>([])
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [savedMessage, setSavedMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    setError('')
    Promise.all([
      api<DirectoryOptions>('/management/options/' + page),
      page === 'all-employees' ? api<Employee[]>('/employees') : [],
      page === 'all-departments' ? api<Department[]>('/departments') : [],
      page === 'manage-permissions' ? api<string[]>('/permissions') : [],
    ]).then(([choices, people, teams, pages]) => {
      if (cancelled) return
      setOptions(choices)
      setEmployees(people)
      setDepartments(teams)
      setPermissions(pages)
    }).catch(reason => { if (!cancelled) setError(reason.message) })
    return () => { cancelled = true }
  }, [page, reload])

  if (!options) {
    return (
      <main className="page-content">
        <PageHeader {...pageDefinitions[page]} />
        {error ? (
          <div>
            <ManagementError error={error} />
            <button type="button" className="outline-button" onClick={() => setReload(reload + 1)}>Retry</button>
          </div>
        ) : <LoadingState label="Loading directory…" />}
      </main>
    )
  }

  const afterCreate = (list: PageKey, message: string) => {
    if (allowedPages.includes(list)) return onNavigate(list)
    setSavedMessage(message)
    setReload(value => value + 1)
    window.scrollTo(0, 0)
  }

  const updateEmployee = (saved: Employee) => {
    setEmployees(employees.map(person => {
      if (person.id === saved.id) return saved
      return person.managerId === saved.id ? { ...person, managerName: saved.name } : person
    }))
    if (saved.id === employee.id) onEmployeeUpdated(saved)
  }

  const deleteEmployee = (id: string) => {
    setEmployees(employees
      .filter(person => person.id !== id)
      .map(person => person.managerId === id ? { ...person, managerId: '', managerName: '' } : person))
  }

  const saveDepartment = (saved: Department) => {
    setDepartments([...departments.filter(item => item.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)))
    if (saved.id === employee.departmentId) onEmployeeUpdated({ ...employee, department: saved.name })
  }

  switch (page) {
    case 'add-employee':
      return <AddEmployeePage key={reload} employees={options.people} departments={options.departments} message={savedMessage}
        onSaved={saved => afterCreate('all-employees', saved.name + ' was added.')} />
    case 'all-employees':
      return <AllEmployeesPage employees={employees} departments={options.departments} viewer={employee}
        onAddEmployee={allowedPages.includes('add-employee') ? () => onNavigate('add-employee') : undefined}
        onSaved={updateEmployee} onDeleted={deleteEmployee} />
    case 'create-department':
      return <CreateDepartmentPage key={reload} employees={options.people} message={savedMessage}
        onSaved={saved => afterCreate('all-departments', saved.name + ' was created.')} />
    case 'all-departments':
      return <AllDepartmentsPage employees={options.people} departments={departments} onSaved={saveDepartment}
        canCreate={allowedPages.includes('create-department')}
        onDeleted={id => setDepartments(departments.filter(item => item.id !== id))} />
    case 'manage-permissions':
      return <ManagePermissionsPage employees={options.people} departments={options.departments} pages={permissions}
        onSaved={saved => setOptions({ ...options, departments: options.departments.map(team => team.id === saved.id ? saved : team) })}
        readOnlyDepartmentId={employee.role === 'admin' ? undefined : employee.departmentId} />
  }
}
