import { createHttpError } from '../utils/httpError.js'

/**
 * Catches unmatched routes and forwards a 404 error to the central error handler.
 */
export function notFound(_req, _res, next) {
  next(createHttpError(404, 'Route not found.'))
}
