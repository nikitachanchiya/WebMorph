import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'
import { connectDatabase } from './config/database.js'
import { assertAuthConfiguration } from './middleware/auth.js'

function redactSecrets(value) {
  let message = String(value ?? 'Unknown startup error')
  for (const secret of [process.env.MONGO_URI, process.env.JWT_SECRET, process.env.INITIAL_OWNER_PASSWORD]) {
    if (secret) message = message.replaceAll(secret, '[REDACTED]')
  }
  return message
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[REDACTED_MONGO_URI]')
    .replace(/((?:password|passwd|secret|token)\s*[:=]\s*)[^,\s;]+/gi, '$1[REDACTED]')
}

async function listen(port) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, '0.0.0.0')
    server.once('error', reject)
    server.once('listening', () => resolve(server))
  })
}

async function startServer() {
  const configuredPort = process.env.PORT || '5002'
  const port = Number(configuredPort)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be an integer from 1 to 65535; received ${JSON.stringify(configuredPort)}.`)
  }

  console.info('[startup] Validating authentication configuration...')
  assertAuthConfiguration()
  console.info('[startup] Authentication configuration is valid.')
  await connectDatabase()
  const server = await listen(port)
  console.info(`[startup] WebMorph API listening on port ${port}.`)
  server.on('error', error => {
    console.error(`[runtime] Express server error (${error.code || error.name || 'unknown'}): ${redactSecrets(error.message)}`)
    process.exit(1)
  })
}

try {
  await startServer()
} catch (error) {
  const detail = redactSecrets(error?.message || error)
  console.error(`[startup] Failed (${error?.name || 'Error'}${error?.code ? `, ${error.code}` : ''}): ${detail}`)
  await mongoose.disconnect().catch(() => {})
  process.exitCode = 1
}
