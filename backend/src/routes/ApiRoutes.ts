import { Router, json } from 'express'
import { identifySession, requireSession } from '../modules/auth/services/Sessions.js'
import attendanceRoutes from '../modules/attendance/routes/AttendanceRoutes.js'
import authRoutes from '../modules/auth/routes/AuthRoutes.js'
import managementRoutes from '../modules/management/routes/ManagementRoutes.js'
import payslipRoutes from '../modules/payroll/routes/PayslipRoutes.js'
import reportRoutes from '../modules/reports/routes/ReportRoutes.js'
import requestRoutes from '../modules/requests/routes/RequestRoutes.js'
import systemRoutes from '../modules/system/routes/SystemRoutes.js'
import workspaceRoutes from '../modules/workspace/routes/WorkspaceRoutes.js'

const apiRoutes = Router()
const maxJsonBody = '16mb'

apiRoutes.use('/system', systemRoutes)
apiRoutes.use(identifySession)
apiRoutes.use('/auth', json({ limit: '16kb' }), authRoutes)

apiRoutes.use(requireSession, json({ limit: maxJsonBody }))
apiRoutes.use(workspaceRoutes)
apiRoutes.use(managementRoutes)
apiRoutes.use(attendanceRoutes)
apiRoutes.use(requestRoutes)
apiRoutes.use(payslipRoutes)
apiRoutes.use(reportRoutes)

export default apiRoutes
