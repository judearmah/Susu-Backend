import { Router } from 'express'
import {
  createGroup,
  deleteGroup,
  getGroup,
  listGroupContributions,
  listGroups,
  listMyGroups,
  updateGroup,
} from '../controllers/groupsController.js'
import { checkId } from '../middleware/checkId.js'
import { findGroup } from '../middleware/findGroup.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { requireGroupOwner } from '../middleware/requireGroupOwner.js'
import { validateGroup, validateGroupUpdate } from '../middleware/validateGroup.js'

const router = Router()

router.get('/', listGroups)
// Must be mounted before `/:id` so Express does not treat "mine" as a group ObjectId and fail with 400.
router.get('/mine', requireAuth, listMyGroups)
router.get('/:id', checkId('group'), findGroup, getGroup)
router.get('/:id/contributions', checkId('group'), findGroup, listGroupContributions)
router.post('/', requireAuth, validateGroup, createGroup)
router.patch(
  '/:id',
  requireAuth,
  checkId('group'),
  findGroup,
  requireGroupOwner,
  validateGroupUpdate,
  updateGroup,
)
router.delete('/:id', requireAuth, checkId('group'), findGroup, requireGroupOwner, deleteGroup)

export default router
