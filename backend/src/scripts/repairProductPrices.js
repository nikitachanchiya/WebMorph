import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import '../models/Category.js'
import Product from '../models/Product.js'
import { realisticPriceForProduct } from '../utils/realisticProductPrice.js'

async function repairProductPrices() {
  await connectDatabase()
  const products = await Product.find({}).populate('category', 'name slug').select('_id seedKey sku name description price category').lean()
  const changes = products.flatMap(product => {
    const price = realisticPriceForProduct(product)
    return price === null || price === product.price ? [] : [{
      updateOne: {
        filter: { _id: product._id },
        update: { $set: { price } },
      },
      report: { name: product.name, before: product.price, after: price },
    }]
  })

  if (changes.length) {
    await Product.bulkWrite(changes.map(({ updateOne }) => ({ updateOne })), { ordered: true })
  }
  console.log(`Product price audit complete: ${products.length} inspected, ${changes.length} updated.`)
  changes.forEach(({ report }) => console.log(`  ${report.name}: ₹${report.before} → ₹${report.after}`))
  const verificationNames = ['Studio Headphones', 'Portable Bluetooth Speaker', 'Wireless Keyboard', 'Everyday Backpack', 'Minimal Desk Lamp']
  const verified = await Product.find({ name: { $in: verificationNames } }).select('name price').lean()
  console.log('Database price verification:')
  verified.forEach(product => console.log(`  ${product.name}: ₹${product.price}`))
  console.log('Historical orders and payments were not modified.')
}

repairProductPrices()
  .catch(error => {
    const safeMessage = String(error.message || 'Unexpected repair error')
      .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[REDACTED_MONGO_URI]')
      .replace(/((?:password|passwd|secret|token)\s*[:=]\s*)[^,\s;]+/gi, '$1[REDACTED]')
    console.error(`Product price repair failed (${error.name || 'Error'}${error.code ? `, ${error.code}` : ''}): ${safeMessage}`)
    process.exitCode = 1
  })
  .finally(async () => { await mongoose.disconnect() })
