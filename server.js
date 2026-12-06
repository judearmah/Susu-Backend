import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import app from './app.js'
import { connectDB } from './config/db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '.env') })

const PORT = Number(process.env.PORT) || 4000

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      process.stdout.write(`Susu Circle API listening on http://localhost:${PORT}\n`)
    })
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message)
    process.exit(1)
  })
