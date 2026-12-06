import { sanitizeText, sanitizeUrl } from '../utils/sanitizeLog.js'

const DUPLICATE_KEY_ERROR_CODE = 11000
const GENERIC_SERVER_ERROR_MESSAGE =
  'Something went wrong on our end. Please try again in a moment.'

/**
 * Maps known Mongoose and Express body-parser errors to `{ status, error }`.
 * Returns null for unrecognized errors.
 */
function mapKnownClientError(err) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return { status: 400, error: 'Invalid JSON request body.' }
  }

  if (err.name === 'CastError') {
    return { status: 400, error: `Invalid ${err.path || 'id'}.` }
  }

  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors ?? {})
      .map((item) => item.message)
      .join(' ')
    return { status: 400, error: message || 'Validation failed.' }
  }

  if (err.code === DUPLICATE_KEY_ERROR_CODE) {
    const duplicateField = err.keyValue ? Object.keys(err.keyValue)[0] : null
    const error = duplicateField
      ? `A record with this ${duplicateField} already exists.`
      : 'A record with this value already exists.'
    return { status: 409, error }
  }

  return null
}

/**
 * Logs sanitized 5xx error details and returns the client-safe error message.
 */
function handleServerError(err, req, status) {
  const safeUrl = sanitizeUrl(req?.originalUrl)
  const safeMessage = sanitizeText(err?.message || 'Unknown error')
  console.error(
    `[${new Date().toISOString()}] ERROR ${req?.method ?? ''} ${safeUrl} -> ${status}: ${safeMessage}`,
  )

  if (process.env.NODE_ENV !== 'production' && err?.stack) {
    console.error(sanitizeText(err.stack))
  }

  if (process.env.NODE_ENV === 'production') {
    return GENERIC_SERVER_ERROR_MESSAGE
  }

  return safeMessage || GENERIC_SERVER_ERROR_MESSAGE
}

/**
 * Central error-handling middleware that formats all JSON error responses in one place.
 * Returns a plain sentence for 500s in production and never leaks secrets or stack traces to clients.
 */
export function errorHandler(err, req, res, _next) {
  const knownError = mapKnownClientError(err)
  if (knownError) {
    return res.status(knownError.status).json({ error: knownError.error })
  }

  const status = err.status || err.statusCode || 500
  if (status >= 500) {
    const error = handleServerError(err, req, status)
    return res.status(500).json({ error })
  }

  return res.status(status).json({ error: err.message })
}
