import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../app.js'
import { getToken } from './helpers.js'

describe('Auth API (/auth)', () => {
  it('POST /auth/register creates a user and returns a JWT without passwordHash', async () => {
    // Arrange
    const payload = {
      name: 'Kwesi Boateng',
      email: 'kwesi@example.com',
      password: 'password123',
    }

    // Act
    const res = await request(app).post('/auth/register').send(payload)

    // Assert
    expect(res.status).toBe(201)
    expect(res.body.token).toBeTruthy()
    expect(res.body.user._id).toBeTruthy()
    expect(res.body.user.email).toBe('kwesi@example.com')
    expect(res.body.user.passwordHash).toBeUndefined()
  })

  it('POST /auth/register rejects a duplicate email with 409', async () => {
    // Arrange
    await getToken({ email: 'duplicate@example.com', password: 'password123' })

    // Act
    const res = await request(app).post('/auth/register').send({
      name: 'Second User',
      email: 'duplicate@example.com',
      password: 'password123',
    })

    // Assert
    expect(res.status).toBe(409)
    expect(res.body.error).toMatch(/already exists/i)
  })

  it('POST /auth/login returns 200 and a JWT for valid credentials', async () => {
    // Arrange
    const { email, password } = await getToken({
      email: 'akosua@example.com',
      password: 'secret123',
    })

    // Act
    const res = await request(app).post('/auth/login').send({ email, password })

    // Assert
    expect(res.status).toBe(200)
    expect(res.body.token).toBeTruthy()
    expect(res.body.user.email).toBe('akosua@example.com')
    expect(res.body.user.passwordHash).toBeUndefined()
  })

  it('POST /auth/login rejects an incorrect password with 401', async () => {
    // Arrange
    const { email } = await getToken({
      email: 'ama@example.com',
      password: 'correct-password',
    })

    // Act
    const res = await request(app).post('/auth/login').send({
      email,
      password: 'wrong-password',
    })

    // Assert
    expect(res.status).toBe(401)
    expect(res.body.error).toMatch(/invalid email or password/i)
  })

  it('rejects requests to protected routes without a valid Bearer token (401)', async () => {
    // Arrange
    const groupPayload = {
      name: 'Unauthenticated Circle',
      amount: 100,
      frequency: 'weekly',
    }

    // Act
    const res = await request(app).post('/groups').send(groupPayload)

    // Assert
    expect(res.status).toBe(401)
    expect(res.body.error).toMatch(/authentication required/i)
  })
})
