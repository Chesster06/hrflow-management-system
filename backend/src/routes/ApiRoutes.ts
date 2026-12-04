import { Router, json } from 'express'
import { identifySession, requireSession } from '../services/Sessions.js'
import attendanceRoutes from './AttendanceRoutes.js'
import authRoutes from './AuthRoutes.js'

const apiRoutes = Router()

apiRoutes.use(identifySession)
apiRoutes.use('/auth', json({ limit: '16kb' }), authRoutes)

apiRoutes.use(requireSession, json({ limit: '256mb' }))
apiRoutes.use(attendanceRoutes)

export default apiRoutes
