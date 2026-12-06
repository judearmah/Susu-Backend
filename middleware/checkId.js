import { createHttpError } from '../utils/httpError.js'
import { parseObjectId } from '../utils/validators.js'

/**
 * Validates `req.params.id` as a MongoDB ObjectId and attaches `req.validId`.
 * Responds with 400 when the route parameter is malformed.
 */
export function checkId(resourceLabel = 'id') {
  return (req, _res, next) => {
    const id = parseObjectId(req.params.id)
    if (!id) {
      return next(createHttpError(400, `Invalid ${resourceLabel} id.`))
    }

    req.validId = id
    return next()
  }
}
