import { Router } from 'express'
import { getSystemInfo } from '../controllers/SystemController.js'

const router = Router()
router.get('/', getSystemInfo)

export default router
