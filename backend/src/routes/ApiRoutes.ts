import { Router, json } from 'express'
import { identifySession, requireSession } from '../services/Sessions.js'
import attendanceRoutes from './AttendanceRoutes.js'
import authRoutes from './AuthRoutes.js'
import payslipRoutes from './PayslipRoutes.js'
import reportRoutes from './ReportRoutes.js'
import requestRoutes from './RequestRoutes.js'
import systemRoutes from './SystemRoutes.js'

const apiRoutes = Router()

apiRoutes.use('/system', systemRoutes)
apiRoutes.use(identifySession)
apiRoutes.use('/auth', json({ limit: '16kb' }), authRoutes)

apiRoutes.use(requireSession, json({ limit: '64mb' }))
apiRoutes.use(attendanceRoutes)
apiRoutes.use(requestRoutes)
apiRoutes.use(payslipRoutes)
apiRoutes.use(reportRoutes)

export default apiRoutes
