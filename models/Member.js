import mongoose from 'mongoose'

const memberSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Member name is required.'],
      trim: true,
    },
    paid: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

export const Member = mongoose.model('Member', memberSchema)
