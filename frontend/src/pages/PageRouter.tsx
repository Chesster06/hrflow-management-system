import { DashboardPage } from './DashboardPage'
import type { Employee } from '../types/EmployeeTypes'
import type { PageKey } from '../types/PageTypes'

type PageRouterProps = {
  page: PageKey
  allowedPages: PageKey[]
  onNavigate: (page: PageKey) => void
  employee: Employee
}

export function PageRouter({ page, allowedPages, onNavigate, employee }: PageRouterProps) {
  return <DashboardPage
    employee={employee}
    allowedPages={allowedPages}
    onNavigate={onNavigate}
  />
}
