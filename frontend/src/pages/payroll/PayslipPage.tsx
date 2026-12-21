import { DataTable } from '../../components/pages/DataTable'
import { Download } from 'lucide-react'
import { useResource } from '../../api/UseResource'
import { PageHeader, PagePanel } from '../../components/pages/PageLayout'
import { pageDefinitions } from '../../config/PageDefinitions'

type Payslip = {
  id: string
  month: string
  employee: string
  employeeId: string
  gross: string
  deductions: string
  net: string
}

export function PayslipPage() {
  const page = pageDefinitions.payslip
  const { data: payslips, error } = useResource<Payslip[]>('/payslips')
  return (
    <main className="page-content">
      <PageHeader {...page} />
      <PagePanel title="My payslips" description="View and download your payslips by pay period.">
        <div className="table-wrapper">
          <DataTable className="data-table payslip-table">
            <thead><tr><th>Pay period</th><th>Employee</th><th>Gross pay</th><th>Deductions</th><th>Net pay</th><th>Action</th></tr></thead>
            <tbody>{payslips?.length ? payslips.map(slip => (
              <tr key={slip.id}>
                <td>{slip.month}</td><td>{slip.employee} ({slip.employeeId})</td>
                {slip.gross === '0.00' ? <td colSpan={3}>Amounts unavailable — see PDF</td> :
                  <><td>RM {slip.gross}</td><td>RM {slip.deductions}</td><td>RM {slip.net}</td></>}
                <td><a className="table-action" href={'/api/v1/payslips/' + slip.id + '/file'} download
                  aria-label={`Download payslip for ${slip.employee}`} title="Download PDF"><Download size={16} /></a></td>
              </tr>
            )) : <tr><td className="table-empty-cell" colSpan={6}>{error || (payslips ? 'No payslips are available yet.' : 'Loading…')}</td></tr>}</tbody>
          </DataTable>
        </div>
      </PagePanel>
    </main>
  )
}
