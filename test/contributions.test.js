import mongoose from 'mongoose'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../app.js'
import { getToken } from './helpers.js'

describe('Contributions API (/contributions & /groups/:id/contributions)', () => {
  it('POST /contributions creates a contribution for an existing group and member', async () => {
    // Arrange
    const { token } = await getToken()
    const groupRes = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Tema Savers', amount: 150, frequency: 'weekly' })
    const groupId = groupRes.body._id

    const memberRes = await request(app)
      .post('/members')
      .set('Authorization', `Bearer ${token}`)
      .send({ groupId, name: 'Esi Arthur', paid: true })

    // Act
    const res = await request(app)
      .post('/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        groupId,
        memberId: memberRes.body._id,
        amount: 150,
        date: '2026-12-01',
      })

    // Assert
    expect(res.status).toBe(201)
    expect(res.body.amount).toBe(150)
    expect(res.body.memberName).toBe('Esi Arthur')
    expect(res.body.memberId.name).toBe('Esi Arthur')
  })

  it('GET /contributions?groupId=<id> lists contributions for that group', async () => {
    // Arrange
    const { token } = await getToken()
    const groupRes = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Kumasi Circle', amount: 100, frequency: 'weekly' })
    const groupId = groupRes.body._id

    await request(app)
      .post('/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({ groupId, memberName: 'Yaw Mensah', amount: 100, date: '2026-12-02' })

    // Act
    const res = await request(app).get(`/contributions?groupId=${groupId}`)

    // Assert
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].memberName).toBe('Yaw Mensah')
  })

  it('GET /groups/:id/contributions returns contributions and computed totalSaved', async () => {
    // Arrange
    const { token } = await getToken()
    const groupRes = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Total Test Circle', amount: 50, frequency: 'weekly' })
    const groupId = groupRes.body._id

    await request(app)
      .post('/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({ groupId, memberName: 'Abena', amount: 10.1, date: '2026-12-01' })

    await request(app)
      .post('/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({ groupId, memberName: 'Kojo', amount: 20.2, date: '2026-12-02' })

    // Act
    const res = await request(app).get(`/groups/${groupId}/contributions`)

    // Assert
    expect(res.status).toBe(200)
    expect(res.body.count).toBe(2)
    expect(res.body.totalSaved).toBe(30.3)
    expect(res.body.contributions).toHaveLength(2)
  })

  it('DELETE /contributions/:id deletes a contribution and returns 204', async () => {
    // Arrange
    const { token } = await getToken()
    const groupRes = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Delete Contrib Circle', amount: 100, frequency: 'weekly' })

    const contribRes = await request(app)
      .post('/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        groupId: groupRes.body._id,
        memberName: 'Nana',
        amount: 100,
        date: '2026-12-03',
      })

    // Act
    const delRes = await request(app)
      .delete(`/contributions/${contribRes.body._id}`)
      .set('Authorization', `Bearer ${token}`)

    // Assert
    expect(delRes.status).toBe(204)
  })

  it('POST /contributions returns 400 when amount is invalid', async () => {
    // Arrange
    const { token } = await getToken()
    const groupRes = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Validation Circle', amount: 100, frequency: 'weekly' })

    // Act
    const res = await request(app)
      .post('/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        groupId: groupRes.body._id,
        memberName: 'Nana',
        amount: 0,
        date: '2026-12-03',
      })

    // Assert
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/greater than 0/i)
  })

  it('POST /contributions returns 404 when the target group does not exist', async () => {
    // Arrange
    const { token } = await getToken()
    const missingGroupId = new mongoose.Types.ObjectId().toString()

    // Act
    const res = await request(app)
      .post('/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        groupId: missingGroupId,
        memberName: 'Nana',
        amount: 100,
        date: '2026-12-03',
      })

    // Assert
    expect(res.status).toBe(404)
    expect(res.body.error).toMatch(/group not found/i)
  })

  it('DELETE /contributions/:id returns 400 for a malformed ObjectId', async () => {
    // Arrange
    const { token } = await getToken()

    // Act
    const res = await request(app)
      .delete('/contributions/bad-id')
      .set('Authorization', `Bearer ${token}`)

    // Assert
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/invalid contribution id/i)
  })
})
