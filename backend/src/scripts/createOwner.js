import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import User from '../models/User.js'

const seedOwnerKey = 'webmorph-demo:v1:owner:studio-collective'
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/

async function createOwner() {
  const name = process.env.INITIAL_OWNER_NAME?.trim()
  const email = process.env.INITIAL_OWNER_EMAIL?.trim().toLowerCase()
  const password = process.env.INITIAL_OWNER_PASSWORD

  if (!name || name.length > 100 || !emailPattern.test(email || '') || !passwordPattern.test(password || '')) {
    throw new Error('Set INITIAL_OWNER_NAME, INITIAL_OWNER_EMAIL, and a 12–128 character INITIAL_OWNER_PASSWORD with upper/lowercase, a number, and a symbol in backend/.env.')
  }

  await connectDatabase()
  const demoOwner = await User.findOne({ seedKey: seedOwnerKey }).select('_id email role')
  const managedOwnerKey = `webmorph-owner:v1:${email}`
  const managedOwner = await User.findOne({ seedKey: managedOwnerKey }).select('_id email role')
  const targetOwner = demoOwner || managedOwner
  const emailOwner = await User.findOne({ email }).select('_id role')
  if (emailOwner && (!targetOwner || !emailOwner._id.equals(targetOwner._id)) && emailOwner.role !== 'owner') {
    throw new Error('That email belongs to an existing customer. Choose a different owner email; existing roles are not promoted.')
  }
  if (emailOwner && (!targetOwner || !emailOwner._id.equals(targetOwner._id)) && emailOwner.role === 'owner') {
    throw new Error('That email already belongs to another owner account. Existing owner records are not merged.')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  if (targetOwner) {
    await User.updateOne({ _id: targetOwner._id }, { $set: { name, email, passwordHash, role: 'owner', isActive: true } }, { runValidators: true })
  } else {
    await User.create({ seedKey: managedOwnerKey, name, email, passwordHash, role: 'owner', isActive: true })
  }
  console.log('Initial owner account is ready. The password was hashed and was not printed.')
}

createOwner()
  .catch(error => {
    if (error.name === 'Error') console.error(`Owner setup failed: ${error.message}`)
    else console.error(`Owner setup failed (${error.name || 'unknown error'}${error.code ? `, ${error.code}` : ''}). See the redacted database diagnostic above for connection failures.`)
    process.exitCode = 1
  })
  .finally(async () => { await mongoose.disconnect() })
