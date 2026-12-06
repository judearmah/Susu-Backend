import { Contribution } from '../models/Contribution.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { createHttpError } from '../utils/httpError.js'
import { parseGroupIdFilter } from '../utils/validators.js'

/**
 * GET /contributions or GET /contributions?groupId=<id> - list contributions, optionally filtered by group.
 */
export const listContributions = asyncHandler(async (req, res, next) => {
  const filter = parseGroupIdFilter(req.query.groupId)
  if (filter.error) {
    return next(createHttpError(400, filter.error))
  }

  const contributions = await Contribution.find(filter.value)
    .populate('memberId', 'name paid')
    .sort({ createdAt: 1 })
  return res.status(200).json(contributions)
})

/**
 * POST /contributions - create a contribution from validated payload.
 */
export const createContribution = asyncHandler(async (req, res) => {
  const created = await Contribution.create(req.validatedContribution)
  const newContribution = await Contribution.findById(created._id).populate('memberId', 'name paid')
  res.status(201).json(newContribution)
})

/**
 * DELETE /contributions/:id - delete a contribution by ID.
 */
export const deleteContribution = asyncHandler(async (req, res, next) => {
  const contribution = await Contribution.findByIdAndDelete(req.validId)
  if (!contribution) {
    return next(createHttpError(404, 'Contribution not found.'))
  }

  return res.status(204).send()
})
