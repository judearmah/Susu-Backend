import mongoose from 'mongoose'

const MONGOOSE_CONNECTED_STATE = 1

/**
 * Guards database-backed routes when MongoDB is not connected.
 * Responds with 503 Service Unavailable and a plain message.
 */
export function requireDb(_req, res, next) {
  if (mongoose.connection.readyState !== MONGOOSE_CONNECTED_STATE) {
    return res.status(503).json({
      error: 'The database is temporarily unavailable. Please try again in a moment.',
    })
  }
  return next()
}
