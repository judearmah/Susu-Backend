import { Group } from '../models/Group.js'
import { Member } from '../models/Member.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { createHttpError } from '../utils/httpError.js'
import { parseObjectId, validateAmount, validateDate, validateName } from '../utils/validators.js'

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
 * Resolves an optional `memberId` and verifies the member belongs to `groupId`.
 */
async function resolveGroupMember(rawMemberId, groupId) {
  if (rawMemberId === undefined || rawMemberId === null) {
    return null
  }

  const memberId = parseObjectId(rawMemberId)
  if (!memberId) {
    throw createHttpError(400, 'memberId must be a valid id.')
  }

  const member = await Member.findById(memberId)
  if (!member) {
    throw createHttpError(404, 'Member not found.')
  }

  if (String(member.groupId) !== groupId) {
    throw createHttpError(400, 'Member does not belong to the specified group.')
  }

  return member
}

/**
 * Resolves the contributor's name from the request body or the matched member record.
 */
function resolveMemberName(rawMemberName, member) {
  if (rawMemberName !== undefined) {
    const nameCheck = validateName(rawMemberName, 'Member name')
    if (nameCheck.error) {
      throw createHttpError(400, nameCheck.error)
    }
    return nameCheck.value
  }

  if (member) {
    return member.name
  }

  throw createHttpError(400, 'Member name or memberId is required.')
}

/**
 * Matches a group member by name (case-insensitive) when `memberId` was omitted.
 */
async function matchMemberIdByName(groupId, memberName) {
  const groupMembers = await Member.find({ groupId })
  const matched = groupMembers.find((item) => item.name.toLowerCase() === memberName.toLowerCase())
  return matched ? matched._id : null
}

/**
 * Validates the request body for recording a contribution:
 * checks group existence, amount > 0, valid date, and that the member exists in the group.
 */
export const validateContribution = asyncHandler(async (req, _res, next) => {
  const body = req.body ?? {}

  const groupId = await requireExistingGroupId(body.groupId)

  const amountCheck = validateAmount(body.amount)
  if (amountCheck.error) {
    return next(createHttpError(400, amountCheck.error))
  }

  const dateCheck = validateDate(body.date)
  if (dateCheck.error) {
    return next(createHttpError(400, dateCheck.error))
  }

  const member = await resolveGroupMember(body.memberId, groupId)
  const memberName = resolveMemberName(body.memberName, member)
  const memberId = member ? member._id : await matchMemberIdByName(groupId, memberName)

  req.validatedContribution = {
    groupId,
    memberId,
    memberName,
    amount: amountCheck.value,
    date: dateCheck.value,
  }

  return next()
})
