import { createHttpError } from '../utils/httpError.js'
import { verifyToken } from '../utils/jwt.js'

const BEARER_PREFIX = 'Bearer '

/**
 * Verifies the Bearer JWT in the Authorization header and attaches `req.user`.
 * Responds with 401 if the token is missing, malformed, or invalid.
 */
export function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization
  if (typeof authHeader !== 'string' || !authHeader.startsWith(BEARER_PREFIX)) {
    return next(createHttpError(401, 'Authentication required.'))
  }

  const token = authHeader.slice(BEARER_PREFIX.length).trim()
  if (!token) {
    return next(createHttpError(401, 'Authentication required.'))
  }

  try {
    const payload = verifyToken(token)
    req.user = {
      id: payload.userId,
      email: payload.email,
      name: payload.name,
    }
    return next()
  } catch {
    return next(createHttpError(401, 'Invalid or expired token.'))
  }
}
