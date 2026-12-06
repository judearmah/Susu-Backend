import { Group } from '../models/Group.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { createHttpError } from '../utils/httpError.js'

/**
 * Looks up a group by `req.validId` (set by checkId) using Group.findById, attaching `req.group`.
 * Responds with 404 when no group is found.
 */
export const findGroup = asyncHandler(async (req, _res, next) => {
  const group = await Group.findById(req.validId)
    .populate('ownerId', 'name email')
    .populate('memberCount')
  if (!group) {
    return next(createHttpError(404, 'Group not found.'))
  }

  req.group = group
  return next()
})
