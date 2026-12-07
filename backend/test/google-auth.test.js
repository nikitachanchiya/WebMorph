import test from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { OAuth2Client } from 'google-auth-library'
import User from '../src/models/User.js'
import app from '../src/app.js'

test('customer Google auth verifies identity, protects roles and legacy accounts, and preserves password auth', async t => {
  const originalFindOne = User.findOne
  const originalCreate = User.create
  const originalVerifyIdToken = OAuth2Client.prototype.verifyIdToken
  const originalEnvironment = {
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    jwtSecret: process.env.JWT_SECRET,
    nodeEnv: process.env.NODE_ENV,
  }
  process.env.GOOGLE_CLIENT_ID = 'webmorph-test-client-id'
  process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-bytes-long'
  process.env.NODE_ENV = 'test'

  const records = []
  const tokenPayloads = new Map()
  let nextId = 1

  User.findOne = filter => {
    const query = {
      collation() { return query },
      select() { return query },
      then(resolve, reject) {
        const found = records.find(user => filter.googleSubject
          ? user.googleSubject === filter.googleSubject
          : user.email.toLowerCase() === filter.email.toLowerCase()) || null
        return Promise.resolve(found).then(resolve, reject)
      },
    }
    return query
  }
  User.create = async details => {
    if (records.some(user => user.email.toLowerCase() === details.email.toLowerCase())) {
      const error = new Error('duplicate key')
      error.code = 11000
      throw error
    }
    const user = { _id: String(nextId++), isActive: true, ...details }
    records.push(user)
    return user
  }
  OAuth2Client.prototype.verifyIdToken = async ({ idToken, audience }) => {
    assert.equal(audience, 'webmorph-test-client-id')
    const payload = tokenPayloads.get(idToken)
    if (!payload) throw new Error('invalid token')
    return { getPayload: () => payload }
  }

  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    User.findOne = originalFindOne
    User.create = originalCreate
    OAuth2Client.prototype.verifyIdToken = originalVerifyIdToken
    if (originalEnvironment.googleClientId === undefined) delete process.env.GOOGLE_CLIENT_ID
    else process.env.GOOGLE_CLIENT_ID = originalEnvironment.googleClientId
    if (originalEnvironment.jwtSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalEnvironment.jwtSecret
    if (originalEnvironment.nodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = originalEnvironment.nodeEnv
  })

  const request = (path, body) => fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const google = payload => {
    const credential = `test-google-token-${tokenPayloads.size + 1}`
    tokenPayloads.set(credential, payload)
    return credential
  }

  const invalid = await request('/api/auth/google', { credential: 'invalid' })
  assert.equal(invalid.status, 401)

  const unverified = await request('/api/auth/google', { credential: google({ sub: 'unverified', email: 'unverified@example.com', email_verified: false }) })
  assert.equal(unverified.status, 403)
  assert.equal(records.length, 0)

  const passwordHash = await bcrypt.hash('ExistingCustomer!Password57', 4)
  records.push({ _id: 'password-customer', name: 'Password Customer', email: 'password@example.com', passwordHash, role: 'customer', isActive: true })
  const existingPassword = await request('/api/auth/google', { credential: google({ sub: 'password-sub', email: 'PASSWORD@example.com', email_verified: true, name: 'Password Customer' }) })
  assert.equal(existingPassword.status, 409)
  assert.equal(records.filter(user => user.email.toLowerCase() === 'password@example.com').length, 1)

  records.push({ _id: 'business-owner', name: 'Owner', email: 'owner@example.com', passwordHash, role: 'owner', isActive: true })
  const ownerAttempt = await request('/api/auth/google', { credential: google({ sub: 'owner-sub', email: 'owner@example.com', email_verified: true }) })
  assert.equal(ownerAttempt.status, 403)
  assert.equal(records.find(user => user.email === 'owner@example.com').role, 'owner')

  const registration = await request('/api/auth/google', { credential: google({ sub: 'new-customer-sub', email: 'New.Customer@example.com', email_verified: true, name: 'New Customer', role: 'owner' }) })
  assert.equal(registration.status, 200)
  const registrationBody = await registration.json()
  assert.equal(registrationBody.user.role, 'customer')
  assert.equal(registrationBody.user.email, 'new.customer@example.com')
  assert.match(registration.headers.get('set-cookie'), /HttpOnly/i)
  assert.equal(records.filter(user => user.email.toLowerCase() === 'new.customer@example.com').length, 1)

  const duplicateEmail = await request('/api/auth/google', { credential: google({ sub: 'different-google-sub', email: 'NEW.CUSTOMER@example.com', email_verified: true, name: 'Duplicate Customer' }) })
  assert.equal(duplicateEmail.status, 409)
  assert.equal(records.filter(user => user.email.toLowerCase() === 'new.customer@example.com').length, 1)

  const login = await request('/api/auth/google', { credential: google({ sub: 'new-customer-sub', email: 'new.customer@example.com', email_verified: true, name: 'Renamed Customer' }) })
  assert.equal(login.status, 200)
  assert.equal((await login.json()).user.id, registrationBody.user.id)
  assert.equal(records.filter(user => user.email.toLowerCase() === 'new.customer@example.com').length, 1)

  const registrationWithPassword = await request('/api/auth/register', { name: 'Form Customer', email: 'form@example.com', password: 'FormCustomer!Password57' })
  assert.equal(registrationWithPassword.status, 201)
  assert.equal((await registrationWithPassword.json()).user.role, 'customer')
  const passwordLogin = await request('/api/auth/login', { email: 'form@example.com', password: 'FormCustomer!Password57' })
  assert.equal(passwordLogin.status, 200)
  assert.match(passwordLogin.headers.get('set-cookie'), /HttpOnly/i)
})
