import { Upload } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../../api/Api'
import { useResource } from '../../api/UseResource'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'
import type { Employee } from '../../types/EmployeeTypes'

function toSen(value: string) {
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(value)) return null
  const [ringgit, sen = ''] = value.split('.')
  return Number(ringgit) * 100 + Number(sen.padEnd(2, '0'))
}

function encodePdf(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('Unable to read this file.'))
    reader.readAsDataURL(file)
  })
}

export function AssignPayslipPage() {
  const { data: employees, error: employeeError } = useResource<Employee[]>('/payslips/assign/employees')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [gross, setGross] = useState('')
  const [deductions, setDeductions] = useState('')
  const grossSen = toSen(gross)
  const deductionsSen = toSen(deductions)
  const net = grossSen && deductionsSen !== null && deductionsSen <= grossSen
    ? ((grossSen - deductionsSen) / 100).toFixed(2) : ''

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    if (!net) {
      setMessage('')
      setError(!grossSen ? 'Enter gross pay greater than zero.' : 'Deductions cannot exceed gross pay.')
      return
    }
    const file = fields.get('file')
    if (!(file instanceof File) || !file.size || file.type !== 'application/pdf') {
      setError('Select a non-empty PDF file.')
      setMessage('')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await api('/payslips/assign', 'POST', {
        employeeId: fields.get('employeeId'),
        month: fields.get('month'),
        gross, deductions,
        content: await encodePdf(file),
      })
      form.reset()
      setGross('')
      setDeductions('')
      setMessage('Payslip assigned successfully.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to assign payslip.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="page-content">
      <PageHeader {...pageDefinitions['assign-payslip']} />
      <PagePanel title="Assign monthly payslip" description="Enter the amounts shown on the PDF and check the net pay before assigning it.">
        <form className="form-grid" onSubmit={assign}>
          <label className="form-field"><span>Employee</span>
            <select name="employeeId" className="form-input" required defaultValue="" disabled={saving || !employees}>
              <option value="" disabled>Select an employee</option>
              {employees?.map(person => <option value={person.id} key={person.id}>{person.name} ({person.id})</option>)}
            </select>
          </label>
          <label className="form-field"><span>Pay month</span><input type="month" className="form-input" name="month" required disabled={saving} /></label>
          <label className="form-field"><span>Gross pay (RM)</span>
            <input className="form-input" name="gross" inputMode="decimal" placeholder="3000.00" required disabled={saving}
              pattern="[0-9]{1,10}([.][0-9]{1,2})?" title="Enter up to two decimal places" value={gross} onChange={event => setGross(event.target.value)} />
          </label>
          <label className="form-field"><span>Deductions (RM)</span>
            <input className="form-input" name="deductions" inputMode="decimal" placeholder="0.00" required disabled={saving}
              pattern="[0-9]{1,10}([.][0-9]{1,2})?" title="Enter up to two decimal places" value={deductions} onChange={event => setDeductions(event.target.value)} />
          </label>
          <label className="form-field"><span>Net pay (RM)</span>
            <input className="form-input" readOnly value={net} placeholder="Calculated automatically" />
          </label>
          <label className="form-field"><span>Payslip PDF</span><input className="form-input" id="payslip-upload" name="file" type="file" accept="application/pdf" required disabled={saving} /></label>
          <div className="form-actions assign-payslip-actions">
            <span className="assign-payslip-feedback" role="status">{error || employeeError || message}</span>
            <button className="primary-button" type="submit" disabled={saving || !employees}><Upload size={15} /> Assign payslip</button>
          </div>
        </form>
      </PagePanel>
    </main>
  )
}
