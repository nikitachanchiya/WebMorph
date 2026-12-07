import mongoose from 'mongoose'

function safeDatabaseError(error) {
  const message = String(error?.message || 'Unknown database connection error')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[REDACTED_MONGO_URI]')
    .replace(/((?:password|passwd|secret|token)\s*[:=]\s*)[^,\s;]+/gi, '$1[REDACTED]')

  return {
    name: error?.name || 'Error',
    code: error?.code,
    message,
    cause: error?.cause && error.cause !== error ? safeDatabaseError(error.cause) : undefined,
    servers: error?.reason?.servers
      ? Object.fromEntries(Object.entries(error.reason.servers).map(([host, server]) => [host, {
          name: server?.error?.name,
          code: server?.error?.code,
          message: server?.error?.message
            ?.replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[REDACTED_MONGO_URI]')
            .replace(/((?:password|passwd|secret|token)\s*[:=]\s*)[^,\s;]+/gi, '$1[REDACTED]'),
        }]))
      : undefined,
  }
}

export async function connectDatabase() {
  const { MONGO_URI } = process.env

  if (!MONGO_URI?.trim()) {
    throw new Error('MONGO_URI is missing. Add your MongoDB Atlas connection string to backend/.env.')
  }
  if (!/^mongodb(?:\+srv)?:\/\//i.test(MONGO_URI.trim())) {
    throw new Error('MONGO_URI must start with mongodb:// or mongodb+srv://.')
  }

  const serverSelectionTimeoutMS = Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS) || 15000
  const uri = MONGO_URI.trim()
  let hostname = 'unknown'
  try { hostname = new URL(uri).hostname || hostname } catch {}
  console.info(`[database] Connecting to MongoDB (${uri.startsWith('mongodb+srv://') ? 'SRV' : 'standard'} URI, host ${hostname})...`)
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS })
  } catch (error) {
    console.error('[database] Connection failed:', JSON.stringify(safeDatabaseError(error)))
    throw error
  }
  console.info('[startup] MongoDB connection established.')
}
