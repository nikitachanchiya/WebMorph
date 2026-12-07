
import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export function authCookieName() {
  return process.env.AUTH_COOKIE_NAME || 'webmorph_token'
}

function authCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production'

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: Number(process.env.AUTH_COOKIE_MAX_AGE_MS) || 7 * 24 * 60 * 60 * 1000,
  }
}

export function issueAuthCookie(response, userId) {
  const token = jwt.sign(
    { sub: String(userId) },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      issuer: 'webmorph-api',
      audience: 'webmorph-app',
    }
  )

  response.cookie(authCookieName(), token, authCookieOptions())
}

export function clearAuthCookie(response) {
  const { maxAge, ...clearOptions } = authCookieOptions()

  response.clearCookie(authCookieName(), clearOptions)
}

export function verifiedAuthSubject(token) {
  if (!token) return null

  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'webmorph-api',
      audience: 'webmorph-app',
    })

    return typeof claims.sub === 'string' ? claims.sub : null
  } catch {
    return null
  }
}

export async function requireAuth(request, response, next) {
  const token = request.cookies?.[authCookieName()]

  if (!token) {
    return response.status(401).json({
      error: 'Authentication required.',
    })
  }

  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'webmorph-api',
      audience: 'webmorph-app',
    })

    const user = await User.findById(claims.sub).select(
      '_id name email role businessName isActive dashboardPreferences'
    )

    if (!user?.isActive) {
      return response.status(401).json({
        error: 'Authentication required.',
      })
    }

    request.user = user
    return next()
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'CastError'
    ) {
      return response.status(401).json({
        error: 'Your session is invalid or expired. Please sign in again.',
      })
    }

    return next(error)
  }
}

export function requireRole(role) {
  return (request, response, next) => {
    if (!request.user) {
      return response.status(401).json({
        error: 'Authentication required.',
      })
    }

    if (request.user.role !== role) {
      return response.status(403).json({
        error: 'You do not have access to this resource.',
      })
    }

    return next()
  }
}

export function assertAuthConfiguration() {
  const jwtSecret = process.env.JWT_SECRET?.trim()

  if (!jwtSecret || Buffer.byteLength(jwtSecret) < 32) {
    throw new Error('JWT_SECRET must be set to a secret of at least 32 bytes.')
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '7d'

  if (
    typeof expiresIn !== 'string' ||
    !/^\d+(?:s|m|h|d|w|y)$/.test(expiresIn)
  ) {
    throw new Error('JWT_EXPIRES_IN must use a duration such as 15m, 12h, or 7d.')
  }

  const cookieName = authCookieName()

  if (!/^[A-Za-z0-9_-]{1,64}$/.test(cookieName)) {
    throw new Error('AUTH_COOKIE_NAME contains unsupported characters.')
  }

  const cookieMaxAge = Number(
    process.env.AUTH_COOKIE_MAX_AGE_MS || 7 * 24 * 60 * 60 * 1000
  )

  if (!Number.isSafeInteger(cookieMaxAge) || cookieMaxAge <= 0) {
    throw new Error('AUTH_COOKIE_MAX_AGE_MS must be a positive integer.')
  }

  const frontendOrigin =
    process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

  let parsedOrigin

  try {
    parsedOrigin = new URL(frontendOrigin)
  } catch {
    throw new Error('FRONTEND_ORIGIN must be a valid http or https origin.')
  }

  if (
    !['http:', 'https:'].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== frontendOrigin.replace(/\/$/, '')
  ) {
    throw new Error(
      'FRONTEND_ORIGIN must contain only an http or https origin, without a path.'
    )
  }
}
