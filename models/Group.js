import mongoose from 'mongoose'
import { todayISO } from '../utils/validators.js'

const MIN_GROUP_AMOUNT = 0.01

const groupSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Group name is required.'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required and must be greater than 0.'],
      min: [MIN_GROUP_AMOUNT, 'Amount must be greater than 0.'],
    },
    frequency: {
      type: String,
      enum: ['weekly', 'monthly'],
      default: 'weekly',
    },
    startDate: {
      type: String,
      required: true,
      default: todayISO,
    },
  },
  {
    timestamps: true,
    id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
)

groupSchema.virtual('memberCount', {
  ref: 'Member',
  localField: '_id',
  foreignField: 'groupId',
  count: true,
})

export const Group = mongoose.model('Group', groupSchema)
