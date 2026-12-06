import { sanitizeUrl } from '../utils/sanitizeLog.js'

/**
 * Logs each HTTP request with timestamp, method, sanitized path, response status, and duration.
 * Never logs headers, bodies, or sensitive query parameters.
 */
export function logger(req, res, next) {
  const startedAt = Date.now()

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt
    const safeUrl = sanitizeUrl(req.originalUrl)
    process.stdout.write(
      `[${new Date().toISOString()}] ${req.method} ${safeUrl} ${res.statusCode} (${durationMs}ms)\n`,
    )
  })

  next()
}
