import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import { Group } from './models/Group.js'
import { User } from './models/User.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '.env') })

const BCRYPT_SALT_ROUNDS = 10

const SEED_USER = {
  name: 'Demo User',
  email: 'demo@susucircle.app',
  password: 'SusuDemo123!',
}

const SEED_GROUP = {
  name: 'Sample Susu Circle',
  amount: 100,
  frequency: 'weekly',
}

/**
 * Seeds one test user and one sample group idempotently.
 */
async function seed() {
  await connectDB()

  let user = await User.findOne({ email: SEED_USER.email })
  if (!user) {
    const passwordHash = await bcrypt.hash(SEED_USER.password, BCRYPT_SALT_ROUNDS)
    user = await User.create({
      name: SEED_USER.name,
      email: SEED_USER.email,
      passwordHash,
    })
    process.stdout.write(`Created test user: ${user.email} (${user._id})\n`)
  } else {
    process.stdout.write(`Test user already exists: ${user.email} (${user._id})\n`)
  }

  let group = await Group.findOne({ ownerId: user._id, name: SEED_GROUP.name })
  if (!group) {
    group = await Group.create({
      ownerId: user._id,
      name: SEED_GROUP.name,
      amount: SEED_GROUP.amount,
      frequency: SEED_GROUP.frequency,
    })
    process.stdout.write(`Created sample group: "${group.name}" (${group._id})\n`)
  } else {
    process.stdout.write(`Sample group already exists: "${group.name}" (${group._id})\n`)
  }
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
  })
