import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { createHttpError } from '../utils/httpError.js'
import { signToken } from '../utils/jwt.js'
import { validateName } from '../utils/validators.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6
const BCRYPT_SALT_ROUNDS = 10

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
  }
}

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function buildAuthPayload(user) {
  return {
    token: signToken(user),
    user: sanitizeUser(user),
  }
}

function validateRegistrationInput(body) {
  const nameCheck = validateName(body.name, 'Name')
  if (nameCheck.error) {
    throw createHttpError(400, nameCheck.error)
  }

  const email = normalizeEmail(body.email)
  if (!EMAIL_PATTERN.test(email)) {
    throw createHttpError(400, 'A valid email address is required.')
  }

  if (typeof body.password !== 'string' || body.password.length < MIN_PASSWORD_LENGTH) {
    throw createHttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
  }

  return {
    name: nameCheck.value,
    email,
    password: body.password,
  }
}

/**
 * POST /auth/register - register a new member with a hashed password and return a JWT.
 */
export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password } = validateRegistrationInput(req.body ?? {})

  const existingUser = await User.findOne({ email })
  if (existingUser) {
    return next(createHttpError(409, 'An account with this email already exists.'))
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
  const newUser = await User.create({ name, email, passwordHash })

  return res.status(201).json(buildAuthPayload(newUser))
})

/**
 * POST /auth/login - authenticate an existing member and return a JWT.
 */
export const login = asyncHandler(async (req, res, next) => {
  const body = req.body ?? {}
  const email = normalizeEmail(body.email)
  const password = typeof body.password === 'string' ? body.password : ''

  if (!email || !password) {
    return next(createHttpError(400, 'Email and password are required.'))
  }

  const user = await User.findOne({ email })
  if (!user) {
    return next(createHttpError(401, 'Invalid email or password.'))
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash)
  if (!passwordMatches) {
    return next(createHttpError(401, 'Invalid email or password.'))
  }

  return res.status(200).json(buildAuthPayload(user))
})
