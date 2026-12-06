const SENSITIVE_QUERY_KEYS = new Set([
  'token',
  'password',
  'secret',
  'key',
  'auth',
  'authorization',
])

/**
 * Redacts credentials, Bearer tokens, and MongoDB connection strings from log text.
 */
export function sanitizeText(value) {
  if (typeof value !== 'string') return ''
  return value
    .replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://***:***@')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
}

/**
 * Redacts sensitive query parameters from a request URL before logging.
 */
export function sanitizeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '/'
  const [pathname, queryString] = rawUrl.split('?')
  if (!queryString) return pathname

  const params = new URLSearchParams(queryString)
  for (const key of params.keys()) {
    if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
      params.set(key, '[REDACTED]')
    }
  }
  const cleaned = params.toString()
  return cleaned ? `${pathname}?${cleaned}` : pathname
}
