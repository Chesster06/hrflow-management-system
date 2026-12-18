export type EmploymentType = 'Permanent' | 'Contract' | 'Intern'

export type Employee = {
  id: string
  name: string
  department: string
  position: string
  employmentType: EmploymentType
  startDate: string
  endDate: string
  role?: 'admin' | 'employee'
  email?: string
  departmentId?: string
  phone?: string
  nationality?: string
  workLocation?: string
  workSchedule?: string
  managerId?: string
  managerName?: string
  permissions?: string[]
  disabled?: boolean
  updatedAt?: string
}

function toDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isEmployeeAccessExpired(employee: Pick<Employee, 'employmentType' | 'endDate'>, today = new Date()) {
  return employee.employmentType !== 'Permanent' && Boolean(employee.endDate) && employee.endDate < toDateInputValue(today)
}
