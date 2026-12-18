import { useEffect, useState } from 'react'
import { api } from '../../api/Api'
import { PageHeader } from '../../components/pages/PageLayout'
import { LoadingState } from '../../components/pages/LoadingState'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { Department } from '../../data/Employees'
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
  onNavigate: (page: PageKey) => void
  onEmployeeUpdated: (employee: Employee) => void
}

export function ManagementSection(props: ManagementProps) {
  if (props.page === 'audit-trail') return <AuditTrailPage />
  return <Directory key={props.page} {...props} />
}

function Directory({ page, employee, onNavigate, onEmployeeUpdated }: ManagementProps) {
  const [employees, setEmployees] = useState<Employee[] | null>(null)
  const [departments, setDepartments] = useState<Department[]>([])
  const [permissions, setPermissions] = useState<string[]>([])
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false
    setError('')
    Promise.all([
      api<Employee[]>('/employees'),
      api<Department[]>('/departments'),
      page === 'manage-permissions' ? api<string[]>('/permissions') : [],
    ]).then(([people, teams, pages]) => {
      if (cancelled) return
      setEmployees(people)
      setDepartments(teams)
      setPermissions(pages)
    }).catch(reason => { if (!cancelled) setError(reason.message) })
    return () => { cancelled = true }
  }, [page, reload])

  if (!employees) {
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
      return <AddEmployeePage employees={employees} departments={departments} onSaved={() => onNavigate('all-employees')} />
    case 'all-employees':
      return <AllEmployeesPage employees={employees} departments={departments} onAddEmployee={() => onNavigate('add-employee')} onSaved={updateEmployee} onDeleted={deleteEmployee} />
    case 'create-department':
      return <CreateDepartmentPage employees={employees} onSaved={() => onNavigate('all-departments')} />
    case 'all-departments':
      return <AllDepartmentsPage employees={employees} departments={departments} onSaved={saveDepartment}
        onDeleted={id => setDepartments(departments.filter(item => item.id !== id))} />
    case 'manage-permissions':
      return <ManagePermissionsPage employees={employees} departments={departments} pages={permissions} />
  }
}
