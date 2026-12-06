import { Router } from 'express'
import {
  createMember,
  deleteMember,
  listMembers,
  updateMember,
} from '../controllers/membersController.js'
import { checkId } from '../middleware/checkId.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.get('/', listMembers)
router.post('/', requireAuth, createMember)
router.patch('/:id', requireAuth, checkId('member'), updateMember)
router.delete('/:id', requireAuth, checkId('member'), deleteMember)

export default router
