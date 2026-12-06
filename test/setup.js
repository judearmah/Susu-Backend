import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { afterAll, afterEach, beforeAll } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

process.env.JWT_SECRET = process.env.JWT_SECRET || 'susu-circle-test-secret'

let memoryServer = null

function extractDbName(uri) {
  const withoutQuery = uri.split('?')[0]
  const lastSlash = withoutQuery.lastIndexOf('/')
  return lastSlash >= 0 ? withoutQuery.slice(lastSlash + 1) : ''
}

function hasUsableTestUri(uri) {
  return (
    typeof uri === 'string' &&
    uri.trim().length > 0 &&
    !uri.includes('<username>') &&
    !uri.includes('<password>')
  )
}

beforeAll(async () => {
  const configuredUri = process.env.MONGO_URI_TEST

  if (hasUsableTestUri(configuredUri)) {
    const dbName = extractDbName(configuredUri)
    if (!dbName.endsWith('-test')) {
      throw new Error(
        `Unsafe MONGO_URI_TEST "${dbName}": test database name must end with "-test" (for example "susu-test").`,
      )
    }
    await mongoose.connect(configuredUri)
    return
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server')
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'susu-test' },
  })
  await mongoose.connect(memoryServer.getUri('susu-test'))
})

afterEach(async () => {
  if (mongoose.connection.readyState !== 1) return

  const collections = Object.values(mongoose.connection.collections)
  await Promise.all(collections.map((collection) => collection.deleteMany({})))
})

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
  if (memoryServer) {
    await memoryServer.stop()
    memoryServer = null
  }
})
