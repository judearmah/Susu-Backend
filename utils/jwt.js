import jwt from 'jsonwebtoken'

const TOKEN_EXPIRATION = '7d'

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set.')
  }
  return secret
}

/**
 * Signs a JWT containing the authenticated user's id, email, and name.
 */
export function signToken(user) {
  return jwt.sign(
    { userId: String(user._id ?? user.id), email: user.email, name: user.name },
    getJwtSecret(),
    { expiresIn: TOKEN_EXPIRATION },
  )
}

/**
 * Verifies a JWT and returns its decoded payload.
 */
export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret())
}
