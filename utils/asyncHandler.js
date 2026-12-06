/**
 * Wraps an async Express route handler or middleware and forwards rejections to next(err).
 */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
}
