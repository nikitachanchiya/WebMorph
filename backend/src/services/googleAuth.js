import { OAuth2Client } from 'google-auth-library'
import User from '../models/User.js'

const oauthClient = new OAuth2Client()
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function authError(code) {
  const error = new Error(code)
  error.code = code
  return error
}

async function verifyGoogleCredential(credential, clientId) {
  try {
    const ticket = await oauthClient.verifyIdToken({ idToken: credential, audience: clientId })
    return ticket.getPayload()
  } catch {
    throw authError('GOOGLE_INVALID_CREDENTIAL')
  }
}

export function createGoogleCustomerAuthenticator({
  verifyToken = verifyGoogleCredential,
  users = User,
  getClientId = () => process.env.GOOGLE_CLIENT_ID?.trim(),
} = {}) {
  return async function authenticateGoogleCustomer(credential) {
    const clientId = getClientId()
    if (!clientId) throw new Error('Google authentication is not configured.')

    const payload = await verifyToken(credential, clientId)
    if (typeof payload?.sub !== 'string' || !payload.sub || typeof payload.email !== 'string') throw authError('GOOGLE_INVALID_CREDENTIAL')
    if (payload.email_verified !== true) throw authError('GOOGLE_EMAIL_UNVERIFIED')

    const email = payload.email.trim().toLowerCase()
    if (email.length > 254 || !emailPattern.test(email)) throw authError('GOOGLE_INVALID_CREDENTIAL')
    const googleSubject = payload.sub
    const subjectUser = await users.findOne({ googleSubject }).select('+googleSubject _id name email role isActive')

    if (subjectUser) {
      if (subjectUser.role !== 'customer' || !subjectUser.isActive) throw authError('ACCOUNT_UNAVAILABLE')
      return subjectUser
    }

    // Case-insensitive lookup also protects legacy records whose stored email predates lowercase normalization.
    const emailUser = await users.findOne({ email }).collation({ locale: 'en', strength: 2 }).select('+passwordHash +googleSubject _id name email role isActive')
    if (emailUser) {
      if (emailUser.role !== 'customer') throw authError('ACCOUNT_UNAVAILABLE')
      // Do not silently link password accounts: the user must complete a separate verified linking flow.
      throw authError('ACCOUNT_LINK_REQUIRED')
    }

    const name = typeof payload.name === 'string' && payload.name.trim().length >= 2
      ? payload.name.trim().slice(0, 100)
      : email.slice(0, email.indexOf('@'))

    return users.create({ name, email, googleSubject, role: 'customer' })
  }
}

export const authenticateGoogleCustomer = createGoogleCustomerAuthenticator()
