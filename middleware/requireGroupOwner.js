import { createHttpError } from '../utils/httpError.js'

/**
 * Ensures the authenticated user owns `req.group` (set by findGroup).
 * Responds with 403 if a different user attempts to update or delete the group.
 */
export function requireGroupOwner(req, _res, next) {
  const ownerId = req.group.ownerId?._id ?? req.group.ownerId
  if (String(ownerId) !== String(req.user.id)) {
    return next(createHttpError(403, 'Only the group owner can modify or delete this group.'))
  }
  return next()
}
