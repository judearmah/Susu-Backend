import { Group } from '../models/Group.js'
import { Member } from '../models/Member.js'
import { User } from '../models/User.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { createHttpError } from '../utils/httpError.js'
import {
  parseGroupIdFilter,
  parseObjectId,
  parsePaidState,
  validateName,
} from '../utils/validators.js'

/**
 * Parses and verifies that the target group exists.
 */
async function requireExistingGroupId(rawGroupId) {
  const groupId = parseObjectId(rawGroupId)
  if (!groupId) {
    throw createHttpError(400, 'groupId is required and must be a valid id.')
  }

  const groupExists = await Group.exists({ _id: groupId })
  if (!groupExists) {
    throw createHttpError(404, 'Group not found.')
  }

  return groupId
}

/**
 * Parses an optional `userId` and verifies the user exists when provided.
 */
async function resolveOptionalUserId(rawUserId) {
  if (rawUserId === undefined || rawUserId === null || rawUserId === '') {
    return null
  }

  const userId = parseObjectId(rawUserId)
  if (!userId) {
    throw createHttpError(400, 'userId must be a valid id.')
  }

  const userExists = await User.exists({ _id: userId })
  if (!userExists) {
    throw createHttpError(404, 'User not found.')
  }

  return userId
}

/**
 * GET /members or GET /members?groupId=<id> - list members, optionally filtered by group.
 */
export const listMembers = asyncHandler(async (req, res, next) => {
  const filter = parseGroupIdFilter(req.query.groupId)
  if (filter.error) {
    return next(createHttpError(400, filter.error))
  }

  const members = await Member.find(filter.value)
    .populate('userId', 'name email')
    .sort({ createdAt: 1 })
  return res.status(200).json(members)
})

/**
 * POST /members - add a member to an existing group.
 */
export const createMember = asyncHandler(async (req, res, next) => {
  const body = req.body ?? {}

  const nameCheck = validateName(body.name, 'Member name')
  if (nameCheck.error) {
    return next(createHttpError(400, nameCheck.error))
  }

  const groupId = await requireExistingGroupId(body.groupId)
  const userId = await resolveOptionalUserId(body.userId)

  const paidCheck = parsePaidState(body, { required: false, defaultValue: false })
  if (paidCheck.error) {
    return next(createHttpError(400, paidCheck.error))
  }

  const created = await Member.create({
    groupId,
    userId,
    name: nameCheck.value,
    paid: paidCheck.value,
  })

  const newMember = await Member.findById(created._id).populate('userId', 'name email')
  return res.status(201).json(newMember)
})

/**
 * PATCH /members/:id - update a member's paid/pending status.
 */
export const updateMember = asyncHandler(async (req, res, next) => {
  const member = await Member.findById(req.validId)
  if (!member) {
    return next(createHttpError(404, 'Member not found.'))
  }

  const paidCheck = parsePaidState(req.body ?? {}, { required: true })
  if (paidCheck.error) {
    return next(createHttpError(400, paidCheck.error))
  }

  member.paid = paidCheck.value
  await member.save()
  return res.status(200).json(member)
})

/**
 * DELETE /members/:id - remove a member.
 */
export const deleteMember = asyncHandler(async (req, res, next) => {
  const member = await Member.findByIdAndDelete(req.validId)
  if (!member) {
    return next(createHttpError(404, 'Member not found.'))
  }

  return res.status(204).send()
})
