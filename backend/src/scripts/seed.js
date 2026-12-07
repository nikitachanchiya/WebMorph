import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import User from '../models/User.js'
import Category from '../models/Category.js'
import Product from '../models/Product.js'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Review from '../models/Review.js'
import { categoryData, customerData, orderData, paymentData, productData, reviewData, seedPrefix } from '../seed/seedData.js'

async function upsertBySeedKey(Model, documents) {
  if (!documents.length) return
  await Model.bulkWrite(documents.map(document => ({
    updateOne: {
      filter: { seedKey: document.seedKey },
      update: { $setOnInsert: document },
      upsert: true,
    },
  })), { ordered: true })
}

async function seed() {
  await connectDatabase()

  const ownerData = {
    seedKey: `${seedPrefix}owner:studio-collective`,
    name: 'Demo Business Owner',
    email: 'owner@webmorph.example.test',
    role: 'owner',
    businessName: 'Studio Collective Demo',
    isActive: true,
  }
  await upsertBySeedKey(User, [ownerData])
  const owner = await User.findOne({ seedKey: ownerData.seedKey }).select('_id').lean()
  const customers = customerData().map(customer => ({ ...customer }))
  await upsertBySeedKey(User, customers.map(customer => ({ ...customer })))
  const customerDocs = await User.find({ seedKey: { $in: customers.map(customer => customer.seedKey) } }).select('_id name email').lean()

  const categoryDocs = categoryData.map(category => ({
    seedKey: `${seedPrefix}category:${category.slug}`,
    ...category,
    owner: owner._id,
    isActive: true,
  }))
  await upsertBySeedKey(Category, categoryDocs)
  const storedCategories = await Category.find({ seedKey: { $in: categoryDocs.map(category => category.seedKey) } }).select('_id slug').lean()
  const categoryBySlug = new Map(storedCategories.map(category => [category.slug, category]))

  const productsToSeed = productData.map(({ categorySlug, ...product }) => ({
    ...product,
    owner: owner._id,
    category: categoryBySlug.get(categorySlug)._id,
  }))
  await upsertBySeedKey(Product, productsToSeed)
  // Refresh only seeded image URLs and prices; preserve unrelated product fields.
  await Product.bulkWrite(productsToSeed.map(product => ({
    updateOne: {
      filter: { seedKey: product.seedKey },
      update: { $set: { imageUrl: product.imageUrl, price: product.price } },
    },
  })), { ordered: true })
  const storedProducts = await Product.find({ seedKey: { $in: productsToSeed.map(product => product.seedKey) } }).select('_id name sku price').lean()

  const customerBySeedKey = new Map(customerDocs.map(customer => [customer.email, customer]))
  const orderInputs = orderData({ ownerId: owner._id, customers: customers.map(customer => customerBySeedKey.get(customer.email)), products: storedProducts, currency: 'INR' })
  // Existing demo orders are immutable on seed reruns; new inserts use INR values.
  await upsertBySeedKey(Order, orderInputs)
  const storedOrders = await Order.find({ seedKey: { $in: orderInputs.map(order => order.seedKey) } }).select('_id orderNumber customer totalAmount currency status placedAt').lean()

  await upsertBySeedKey(Payment, storedOrders.map(paymentData))
  await upsertBySeedKey(Review, reviewData({ customers: customerDocs, products: storedProducts }))

  const counts = await Promise.all([User, Category, Product, Order, Payment, Review].map(Model => Model.countDocuments({ seedKey: new RegExp(`^${seedPrefix}`) })))
  const labels = ['users (1 owner + 30 customers)', 'categories', 'products', 'orders', 'payments', 'reviews']
  console.log('Seed complete:')
  labels.forEach((label, index) => console.log(`  ${label}: ${counts[index]}`))
}

seed()
  .catch(() => {
    console.error('Seed failed. Verify MongoDB connectivity and inspect for unique-key conflicts; no existing unseeded documents are updated or deleted.')
    process.exitCode = 1
  })
  .finally(async () => { await mongoose.disconnect() })
