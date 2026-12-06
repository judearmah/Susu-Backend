import dns from 'node:dns'
import mongoose from 'mongoose'
import { sanitizeText } from '../utils/sanitizeLog.js'

const SERVER_SELECTION_TIMEOUT_MS = 5000
const FALLBACK_DNS_SERVERS = ['8.8.8.8', '1.1.1.1']

let listenersAttached = false

async function connectWithUri(uri) {
  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
  })
  process.stdout.write(`MongoDB connected: ${conn.connection.host}\n`)
  return conn
}

/**
 * Connects to MongoDB using MONGO_URI from the environment.
 * Falls back to public DNS servers if an SRV lookup fails locally, and exits
 * with a clear, secret-free message if the URI is missing or connection fails.
 */
export async function connectDB() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    console.error('Startup failed: MONGO_URI environment variable is not set.')
    process.exit(1)
  }

  if (!listenersAttached) {
    listenersAttached = true
    mongoose.connection.on('error', (err) => {
      console.error(`MongoDB connection error: ${sanitizeText(err.message)}`)
    })
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected. Database routes will return 503 until reconnected.')
    })
  }

  try {
    return await connectWithUri(uri)
  } catch (err) {
    const isSrvLookupFailure =
      uri.startsWith('mongodb+srv://') &&
      typeof err?.message === 'string' &&
      err.message.includes('querySrv')

    if (isSrvLookupFailure) {
      try {
        dns.setServers(FALLBACK_DNS_SERVERS)
        return await connectWithUri(uri)
      } catch (retryErr) {
        console.error(
          `Failed to connect to MongoDB: ${sanitizeText(retryErr.message)}. Check MONGO_URI and MongoDB Atlas network access.`,
        )
        process.exit(1)
      }
    }

    console.error(
      `Failed to connect to MongoDB: ${sanitizeText(err.message)}. Check MONGO_URI and MongoDB Atlas network access.`,
    )
    process.exit(1)
  }
}
