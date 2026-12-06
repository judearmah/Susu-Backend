/**
 * Custom error carrying an HTTP status code for centralized error handling.
 */
export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

/**
 * Helper to create an HttpError instance.
 */
export function createHttpError(status, message) {
  return new HttpError(status, message)
}
