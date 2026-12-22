import { Router } from 'express'
import { getAuthenticatedUser } from '../../../shared/Access.js'
import { getDashboard, getNotifications } from '../services/WorkspaceService.js'

const router = Router()

router.get('/notifications', (request, response) => {
  response.json(getNotifications(getAuthenticatedUser(request)))
})

router.get('/dashboard', (request, response) => {
  response.json(getDashboard(getAuthenticatedUser(request)))
})

export default router
