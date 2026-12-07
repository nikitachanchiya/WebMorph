import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import User from '../models/User.js'
import { authCookieName, clearAuthCookie, issueAuthCookie, requireAuth, verifiedAuthSubject } from '../middleware/auth.js'
import { clearCommandContext } from '../commands/contextStore.js'
import { authenticateGoogleCustomer } from '../services/googleAuth.js'

const router = Router()
router.use((_request, response, next) => {
  response.set('Cache-Control', 'private, no-store, max-age=0')
  response.set('Vary', 'Cookie')
  next()
})
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, skipSuccessfulRequests: true, message: { error: 'Too many sign-in attempts. Please try again later.' } })
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many registration attempts. Please try again later.' } })
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/

function safeUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role }
}

router.post('/register', registerLimiter, async (request, response, next) => {
  const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
  const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
  const password = typeof request.body?.password === 'string' ? request.body.password : ''

  if (name.length < 2 || name.length > 100) return response.status(400).json({ error: 'Enter a name between 2 and 100 characters.' })
  if (email.length > 254 || !emailPattern.test(email)) return response.status(400).json({ error: 'Enter a valid email address.' })
  if (!passwordPattern.test(password)) return response.status(400).json({ error: 'Password must be 12–128 characters and include lowercase, uppercase, a number, and a symbol.' })

  try {
    const existing = await User.findOne({ email }).collation({ locale: 'en', strength: 2 }).select('_id')
    if (existing) return response.status(409).json({ error: 'An account with that email already exists.' })

    const passwordHash = await bcrypt.hash(password, 12)
    // Public registration always creates a customer; any submitted role is ignored.
    const user = await User.create({ name, email, passwordHash, role: 'customer' })
    clearCommandContext(user._id)
    issueAuthCookie(response, user._id)
    return response.status(201).json({ user: safeUser(user) })
  } catch (error) {
    if (error.code === 11000) return response.status(409).json({ error: 'An account with that email already exists.' })
    return next(error)
  }
})

router.post('/google', loginLimiter, async (request, response, next) => {
  const credential = typeof request.body?.credential === 'string' ? request.body.credential : ''
  if (!credential || credential.length > 8192) return response.status(400).json({ error: 'A valid Google credential is required.' })

  try {
    const user = await authenticateGoogleCustomer(credential)
    clearCommandContext(user._id)
    issueAuthCookie(response, user._id)
    return response.json({ user: safeUser(user) })
  } catch (error) {
    if (error.code === 'GOOGLE_INVALID_CREDENTIAL') return response.status(401).json({ error: 'Google sign-in could not be verified. Please try again.' })
    if (error.code === 'GOOGLE_EMAIL_UNVERIFIED') return response.status(403).json({ error: 'Your Google account must have a verified email address.' })
    if (error.code === 'ACCOUNT_LINK_REQUIRED') return response.status(409).json({ error: 'An account with this email already exists. Sign in with your password; Google sign-in has not been linked to this account.' })
    if (error.code === 'ACCOUNT_UNAVAILABLE') return response.status(403).json({ error: 'This account cannot sign in with Google.' })
    if (error.code === 11000) return response.status(409).json({ error: 'An account with that email already exists.' })
    return next(error)
  }
})

router.post('/login', loginLimiter, async (request, response, next) => {
  const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
  const password = typeof request.body?.password === 'string' ? request.body.password : ''
  if (!emailPattern.test(email) || !password || password.length > 128) return response.status(400).json({ error: 'Enter a valid email and password.' })

  try {
    const user = await User.findOne({ email }).select('+passwordHash name email role businessName isActive')
    const validPassword = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false
    if (!validPassword || !user.isActive) return response.status(401).json({ error: 'Email or password is incorrect.' })
    clearCommandContext(user._id)
    issueAuthCookie(response, user._id)
    return response.json({ user: safeUser(user) })
  } catch (error) {
    return next(error)
  }
})

router.get('/me', requireAuth, (request, response) => response.json({ user: safeUser(request.user) }))

router.post('/logout', (request, response) => {
  const subject = verifiedAuthSubject(request.cookies?.[authCookieName()])
  if (subject) clearCommandContext(subject)
  clearAuthCookie(response)
  return response.status(200).json({ message: 'Signed out.' })
})

export default router
