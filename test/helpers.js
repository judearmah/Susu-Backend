import request from 'supertest'
import app from '../app.js'

let userCounter = 0

/**
 * Registers a fresh user (or uses provided credentials) and returns `{ token, user, email, password }`.
 * Used by every integration test that requires an authenticated session.
 */
export async function getToken(overrides = {}) {
  userCounter += 1
  const userData = {
    name: overrides.name ?? `Test User ${userCounter}`,
    email: overrides.email ?? `testuser${userCounter}-${Date.now()}@example.com`,
    password: overrides.password ?? 'password123',
  }

  const res = await request(app).post('/auth/register').send(userData)

  if (res.status !== 201 || !res.body?.token) {
    throw new Error(`getToken failed (${res.status}): ${JSON.stringify(res.body)}`)
  }

  return {
    token: res.body.token,
    user: res.body.user,
    email: userData.email,
    password: userData.password,
  }
}
