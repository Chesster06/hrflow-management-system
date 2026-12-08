import { Router, json } from 'express'
import { identifySession, requireSession } from '../services/Sessions.js'
import attendanceRoutes from './AttendanceRoutes.js'
import authRoutes from './AuthRoutes.js'
import requestRoutes from './RequestRoutes.js'

const apiRoutes = Router()

apiRoutes.use(identifySession)
apiRoutes.use('/auth', json({ limit: '16kb' }), authRoutes)

apiRoutes.use(requireSession, json({ limit: '128mb' }))
apiRoutes.use(attendanceRoutes)
apiRoutes.use(requestRoutes)

export default apiRoutes
