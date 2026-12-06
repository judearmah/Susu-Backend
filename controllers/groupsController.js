import { Contribution } from '../models/Contribution.js'
import { Group } from '../models/Group.js'
import { Member } from '../models/Member.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { calculateContributionTotal } from '../utils/totals.js'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_LIMIT = 6
const MAX_PAGE_LIMIT = 50

const SORT_OPTIONS = {
  oldest: { createdAt: 1 },
  createdAt: { createdAt: 1 },
  newest: { createdAt: -1 },
  '-createdAt': { createdAt: -1 },
  name: { name: 1, createdAt: 1 },
  '-name': { name: -1, createdAt: 1 },
  amount: { amount: 1, createdAt: 1 },
  '-amount': { amount: -1, createdAt: 1 },
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function parsePositiveInteger(value, fallback, max) {
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed < 1) return fallback
  return max ? Math.min(parsed, max) : parsed
}

async function fetchPaginatedGroups(baseFilter, query) {
  const filter = { ...baseFilter }
  const search = typeof query.search === 'string' ? query.search.trim() : ''
  if (search) {
    filter.name = { $regex: escapeRegex(search), $options: 'i' }
  }

  const sort = SORT_OPTIONS[query.sort] ?? SORT_OPTIONS.oldest
  const page = parsePositiveInteger(query.page, DEFAULT_PAGE)
  const limit = parsePositiveInteger(query.limit, DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT)
  const skip = (page - 1) * limit

  const [groups, total] = await Promise.all([
    Group.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('ownerId', 'name email')
      .populate('memberCount'),
    Group.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  return {
    groups,
    total,
    page,
    limit,
    totalPages,
  }
}

/**
 * GET /groups - list groups with optional search, sort, and pagination.
 * Populates each group's owner email/name and memberCount.
 */
export const listGroups = asyncHandler(async (req, res) => {
  const paginatedGroups = await fetchPaginatedGroups({}, req.query)
  res.status(200).json(paginatedGroups)
})

/**
 * GET /groups/mine - list only the logged-in user's groups (routed above /:id).
 */
export const listMyGroups = asyncHandler(async (req, res) => {
  const paginatedGroups = await fetchPaginatedGroups({ ownerId: req.user.id }, req.query)
  res.status(200).json(paginatedGroups)
})

/**
 * GET /groups/:id - return the group attached by findGroup middleware.
 */
export const getGroup = asyncHandler(async (req, res) => {
  res.status(200).json(req.group)
})

/**
 * GET /groups/:id/contributions - list contributions for a group with populated member names
 * and the server-computed total saved from all contribution amounts.
 */
export const listGroupContributions = asyncHandler(async (req, res) => {
  const contributions = await Contribution.find({ groupId: req.group._id })
    .populate('memberId', 'name paid')
    .sort({ date: -1, createdAt: -1 })

  const totalSaved = calculateContributionTotal(contributions)

  res.status(200).json({
    groupId: req.group._id,
    contributions,
    totalSaved,
    count: contributions.length,
  })
})

/**
 * POST /groups - create a new group from validated payload, saving the authenticated ownerId.
 */
export const createGroup = asyncHandler(async (req, res) => {
  const created = await Group.create({
    ownerId: req.user.id,
    ...req.validatedGroup,
  })

  const newGroup = await Group.findById(created._id)
    .populate('ownerId', 'name email')
    .populate('memberCount')

  res.status(201).json(newGroup)
})

/**
 * PATCH /groups/:id - update fields on the group owned by the authenticated user.
 */
export const updateGroup = asyncHandler(async (req, res) => {
  Object.assign(req.group, req.validatedGroupUpdate)
  await req.group.save()
  res.status(200).json(req.group)
})

/**
 * DELETE /groups/:id - delete the group found by findGroup and cascade its members & contributions.
 */
export const deleteGroup = asyncHandler(async (req, res) => {
  const groupId = req.group._id
  await Promise.all([
    Group.findByIdAndDelete(groupId),
    Member.deleteMany({ groupId }),
    Contribution.deleteMany({ groupId }),
  ])

  res.status(204).send()
})
