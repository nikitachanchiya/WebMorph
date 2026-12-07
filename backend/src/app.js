import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import analyticsRoutes from './routes/analytics.js'
import authRoutes from './routes/auth.js'
import customerRoutes from './routes/customer.js'
import commandRoutes from './routes/commands.js'
import ownerRoutes from './routes/owner.js'

const app = express()

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json({ limit: '20kb' }))
app.use(cookieParser())
app.use('/api/auth', authRoutes)
app.use('/api/customer', customerRoutes)
app.use('/api/owner', ownerRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/commands', commandRoutes)

app.get('/api/health', (_request, response) => {
  const databaseConnected = mongoose.connection.readyState === 1

  response.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'unavailable',
    database: databaseConnected ? 'connected' : 'disconnected',
  })
})

app.use((error, _request, response, _next) => {
  console.error('API request failed:', error?.name || 'UnknownError')
  response.status(500).json({ error: 'An unexpected server error occurred.' })
})

export default app
