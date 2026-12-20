import { Router, json } from 'express'
import { identifySession, requireSession } from '../services/Sessions.js'
import attendanceRoutes from './AttendanceRoutes.js'
import authRoutes from './AuthRoutes.js'
import managementRoutes from './ManagementRoutes.js'
import payslipRoutes from './PayslipRoutes.js'
import reportRoutes from './ReportRoutes.js'
import requestRoutes from './RequestRoutes.js'
import systemRoutes from './SystemRoutes.js'
import workspaceRoutes from './WorkspaceRoutes.js'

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
