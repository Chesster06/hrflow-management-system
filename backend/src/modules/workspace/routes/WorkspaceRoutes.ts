import { Router } from 'express'
import { z } from 'zod'
import { getAuthenticatedUser, ApiError, audit } from '../../../shared/Access.js'
import { getDashboard, getNotifications, postAnnouncement, removeAnnouncement } from '../services/WorkspaceService.js'

const router = Router()

router.get('/notifications', (request, response) => {
  response.json(getNotifications(getAuthenticatedUser(request)))
})

router.get('/dashboard', (request, response) => {
  response.json(getDashboard(getAuthenticatedUser(request)))
})

router.post('/announcements', (request, response) => {
  const currentUser = getAuthenticatedUser(request)
  if (currentUser.role !== 'admin') throw new ApiError(403, 'Only administrators can post announcements.')
  const { message } = z.strictObject({ message: z.string().trim().min(1).max(500) }).parse(request.body)
  const announcementId = postAnnouncement(message, currentUser.id,
    createdId => audit(request, 'Posted announcement', 'Dashboard', createdId))
  response.status(201).json({ id: announcementId })
})

router.delete('/announcements/:id', (request, response) => {
  if (getAuthenticatedUser(request).role !== 'admin') throw new ApiError(403, 'Only administrators can remove announcements.')
  removeAnnouncement(request.params.id,
    () => audit(request, 'Removed announcement', 'Dashboard', request.params.id))
  response.sendStatus(204)
})

export default router
