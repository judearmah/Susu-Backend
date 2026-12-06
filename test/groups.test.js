import mongoose from 'mongoose'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../app.js'
import { Contribution } from '../models/Contribution.js'
import { Member } from '../models/Member.js'
import { getToken } from './helpers.js'

describe('Groups API (/groups & /health)', () => {
  it('GET /health returns 200 when connected to the test database', async () => {
    // Arrange & Act
    const res = await request(app).get('/health')

    // Assert
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
    expect(res.body.database).toBe('connected')
  })

  it('POST /groups creates a group for the authenticated user', async () => {
    // Arrange
    const { token, email } = await getToken()
    const payload = {
      name: 'Accra Builders Susu',
      amount: 200,
      frequency: 'monthly',
      startDate: '2026-12-01',
    }

    // Act
    const res = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)

    // Assert
    expect(res.status).toBe(201)
    expect(res.body._id).toBeTruthy()
    expect(res.body.name).toBe('Accra Builders Susu')
    expect(res.body.amount).toBe(200)
    expect(res.body.ownerId.email).toBe(email)
  })

  it('GET /groups lists created groups with pagination metadata', async () => {
    // Arrange
    const { token } = await getToken()
    await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Market Traders Circle', amount: 150, frequency: 'weekly' })

    // Act
    const res = await request(app).get('/groups?page=1&limit=10')

    // Assert
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(1)
    expect(res.body.groups).toHaveLength(1)
    expect(res.body.groups[0].name).toBe('Market Traders Circle')
  })

  it('GET /groups/mine returns only groups owned by the logged-in user', async () => {
    // Arrange
    const owner = await getToken()
    const other = await getToken()

    await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Owner Only Circle', amount: 100, frequency: 'weekly' })

    // Act
    const ownerRes = await request(app)
      .get('/groups/mine')
      .set('Authorization', `Bearer ${owner.token}`)
    const otherRes = await request(app)
      .get('/groups/mine')
      .set('Authorization', `Bearer ${other.token}`)

    // Assert
    expect(ownerRes.status).toBe(200)
    expect(ownerRes.body.groups).toHaveLength(1)
    expect(otherRes.status).toBe(200)
    expect(otherRes.body.groups).toHaveLength(0)
  })

  it('PATCH /groups/:id updates a group when requested by its owner', async () => {
    // Arrange
    const { token } = await getToken()
    const created = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Original Name', amount: 100, frequency: 'weekly' })

    // Act
    const res = await request(app)
      .patch(`/groups/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Name', amount: 250 })

    // Assert
    expect(res.status).toBe(200)
    expect(res.body.name).toBe('Updated Name')
    expect(res.body.amount).toBe(250)
  })

  it('DELETE /groups/:id deletes the group and cascades members and contributions', async () => {
    // Arrange
    const { token } = await getToken()
    const groupRes = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Cascade Circle', amount: 100, frequency: 'weekly' })
    const groupId = groupRes.body._id

    const memberRes = await request(app)
      .post('/members')
      .set('Authorization', `Bearer ${token}`)
      .send({ groupId, name: 'Kofi Mensah', paid: false })

    await request(app)
      .post('/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({ groupId, memberId: memberRes.body._id, amount: 100, date: '2026-12-01' })

    // Act
    const deleteRes = await request(app)
      .delete(`/groups/${groupId}`)
      .set('Authorization', `Bearer ${token}`)

    // Assert
    expect(deleteRes.status).toBe(204)
    expect(await Member.find({ groupId })).toHaveLength(0)
    expect(await Contribution.find({ groupId })).toHaveLength(0)
  })

  it('POST /groups returns 400 on invalid validation payload', async () => {
    // Arrange
    const { token } = await getToken()

    // Act
    const res = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '', amount: -50 })

    // Assert
    expect(res.status).toBe(400)
    expect(res.body.error).toBeTruthy()
  })

  it('PATCH /groups/:id returns 403 when a different user is not the owner', async () => {
    // Arrange
    const owner = await getToken()
    const intruder = await getToken()
    const created = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Protected Circle', amount: 300, frequency: 'monthly' })

    // Act
    const res = await request(app)
      .patch(`/groups/${created.body._id}`)
      .set('Authorization', `Bearer ${intruder.token}`)
      .send({ amount: 999 })

    // Assert
    expect(res.status).toBe(403)
    expect(res.body.error).toMatch(/owner/i)
  })

  it('GET /groups/:id returns 400 for a malformed ObjectId', async () => {
    // Arrange & Act
    const res = await request(app).get('/groups/not-a-valid-id')

    // Assert
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/invalid group id/i)
  })

  it('GET /groups/:id returns 404 when the group does not exist', async () => {
    // Arrange
    const missingId = new mongoose.Types.ObjectId().toString()

    // Act
    const res = await request(app).get(`/groups/${missingId}`)

    // Assert
    expect(res.status).toBe(404)
    expect(res.body.error).toMatch(/group not found/i)
  })
})
