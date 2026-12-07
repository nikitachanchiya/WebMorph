import { Router } from 'express'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import Category from '../models/Category.js'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Product from '../models/Product.js'
import Review from '../models/Review.js'
import User from '../models/User.js'
import { productImageUrl } from '../utils/productImage.js'
import { customerOrderScope } from '../utils/customerOrderScope.js'
import { calculateOrderTotals } from '../utils/orderPricing.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth, requireRole('customer'), (_req, res, next) => {
  res.set('Cache-Control', 'private, no-store, max-age=0')
  res.set('Vary', 'Cookie')
  next()
})
const validId = value => mongoose.isValidObjectId(value)
router.get('/catalog', async (req, res, next) => {
  try {
    const storeOwner = await Product.findOne({ isActive: true }).select('owner').sort({ createdAt: -1 }).lean()
    const ownerId = storeOwner?.owner
    const filter = { isActive: true, stock: { $gt: 0 }, ...(ownerId ? { owner: ownerId } : {}) }
    if (req.query.category && validId(req.query.category)) filter.category = req.query.category
    if (typeof req.query.search === 'string' && req.query.search.trim()) filter.$text = { $search: req.query.search.trim().slice(0, 100) }
    const products = await Product.find(filter).populate('category', 'name slug').sort({ createdAt: -1 }).limit(100).lean()
    const ratings = await Review.aggregate([{ $match: { isPublished: true, product: { $in: products.map(product => product._id) } } }, { $group: { _id: '$product', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } }])
    const ratingsByProduct = new Map(ratings.map(row => [String(row._id), row]))
    products.forEach(product => {
      product.imageUrl = productImageUrl(product)
      const rating = ratingsByProduct.get(String(product._id))
      product.averageRating = rating ? Number(rating.averageRating.toFixed(1)) : null
      product.reviewCount = rating?.reviewCount || 0
    })
    const categories = await Category.find({ isActive: true, ...(ownerId ? { owner: ownerId } : {}) }).select('name slug').sort({ name: 1 }).lean()
    res.json({ products, categories })
  } catch (e) { next(e) }
})
router.get('/products/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid product.' })
  try {
    const product = await Product.findOne({ _id: req.params.id, isActive: true }).populate('category', 'name slug').lean()
    if (!product) return res.status(404).json({ error: 'Product not found.' })
    product.imageUrl = productImageUrl(product)
    const [reviews, eligibleOrder, existingReview] = await Promise.all([
      Review.find({ product: product._id, isPublished: true }).populate('customer', 'name').sort({ createdAt: -1 }).limit(50).lean(),
      Order.exists({ customer: req.user._id, status: 'delivered', items: { $elemMatch: { product: product._id } } }),
      Review.exists({ product: product._id, customer: req.user._id }),
    ])
    const reviewCustomerIds = reviews.map(review => review.customer?._id).filter(Boolean)
    const verifiedCustomers = reviewCustomerIds.length
      ? new Set((await Order.distinct('customer', { customer: { $in: reviewCustomerIds }, status: 'delivered', items: { $elemMatch: { product: product._id } } })).map(String))
      : new Set()
    const verifiedReviews = reviews.map(review => ({ ...review, verifiedPurchase: Boolean(review.customer?._id && verifiedCustomers.has(String(review.customer._id))) }))
    return res.json({ product, reviews: verifiedReviews, reviewEligibility: { eligible: Boolean(eligibleOrder), alreadyReviewed: Boolean(existingReview) } })
  } catch (e) { next(e) }
})

router.get('/wishlist', async (req, res, next) => {
  try {
    const customer = await User.findOne({ _id: req.user._id, role: 'customer' }).select('wishlist').populate({ path: 'wishlist', select: 'name sku description imageUrl category price stock isActive', populate: { path: 'category', select: 'name slug' } }).lean()
    return res.json({ wishlist: customer?.wishlist || [] })
  } catch (e) { next(e) }
})
router.post('/wishlist/:productId', async (req, res, next) => {
  if (!validId(req.params.productId)) return res.status(400).json({ error: 'Invalid product.' })
  try {
    const product = await Product.findOne({ _id: req.params.productId, isActive: true }).select('_id')
    if (!product) return res.status(404).json({ error: 'Product is unavailable.' })
    await User.updateOne({ _id: req.user._id, role: 'customer' }, { $addToSet: { wishlist: product._id } })
    return res.json({ message: 'Product saved to your wishlist.' })
  } catch (e) { next(e) }
})
router.delete('/wishlist/:productId', async (req, res, next) => {
  if (!validId(req.params.productId)) return res.status(400).json({ error: 'Invalid product.' })
  try {
    await User.updateOne({ _id: req.user._id, role: 'customer' }, { $pull: { wishlist: req.params.productId } })
    return res.json({ message: 'Product removed from your wishlist.' })
  } catch (e) { next(e) }
})
router.get('/orders', async (req, res, next) => {
  try {
    const orders = await Order.find(customerOrderScope(req.user))
      .sort({ placedAt: -1 })
      .limit(100)
      .populate('items.product', 'name sku imageUrl')
      .lean()
    return res.json({ customerId: String(req.user._id), orders })
  } catch (e) { return next(e) }
})
router.post('/checkout', async (req, res, next) => {
  const items = req.body?.items
  if (!Array.isArray(items) || !items.length || items.length > 30) return res.status(400).json({ error: 'Add between 1 and 30 products to your cart.' })
  const quantities = new Map()
  for (const item of items) {
    if (!validId(item?.product) || !Number.isInteger(item?.quantity) || item.quantity < 1 || item.quantity > 50) return res.status(400).json({ error: 'Cart contains an invalid product or quantity.' })
    quantities.set(String(item.product), (quantities.get(String(item.product)) || 0) + item.quantity)
  }
  if ([...quantities.values()].some(q => q > 50)) return res.status(400).json({ error: 'A product quantity cannot exceed 50.' })
  try {
    const ids = [...quantities.keys()]
    const products = await Product.find({ _id: { $in: ids }, isActive: true, stock: { $gt: 0 } }).lean()
    if (products.length !== ids.length) return res.status(400).json({ error: 'One or more products are no longer available.' })
    const ownerId = products[0].owner
    if (products.some(p => !p.owner.equals(ownerId))) return res.status(400).json({ error: 'Your cart must contain products from one store.' })
    const byId = new Map(products.map(p => [String(p._id), p]))
    const orderItems = ids.map(id => { const p = byId.get(id); const quantity = quantities.get(id); if (p.stock < quantity) throw Object.assign(new Error(`${p.name} has only ${p.stock} in stock.`), { status: 409 }); return { product: p._id, productName: p.name, sku: p.sku, quantity, unitPrice: p.price, lineTotal: Number((p.price * quantity).toFixed(2)) } })
    const { subtotal, tax, shipping, totalAmount } = calculateOrderTotals(orderItems.reduce((sum, item) => sum + item.lineTotal, 0))
    const order = await Order.create({ orderNumber: `WM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`, owner: ownerId, customer: req.user._id, items: orderItems, subtotal, tax, shipping, totalAmount, status: 'processing', placedAt: new Date() })
    const reserved = []
    try {
      for (const item of orderItems) {
        const updated = await Product.updateOne({ _id: item.product, stock: { $gte: item.quantity }, isActive: true }, { $inc: { stock: -item.quantity } })
        if (!updated.modifiedCount) throw Object.assign(new Error(`${item.productName} stock changed during checkout. Please try again.`), { status: 409 })
        reserved.push(item)
      }
      await Payment.create({ order: order._id, customer: req.user._id, amount: totalAmount, currency: 'INR', method: 'wallet', status: 'succeeded', transactionId: `DEMO-${order.orderNumber}`, paidAt: new Date() })
    } catch (error) {
      await Promise.all(reserved.map(item => Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })))
      await Order.deleteOne({ _id: order._id })
      throw error
    }
    return res.status(201).json({ order })
  } catch (e) { if (e.status) return res.status(e.status).json({ error: e.message }); return next(e) }
})
router.post('/products/:id/reviews', async (req, res, next) => {
  const rating = req.body?.rating; const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''; const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : ''
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !title || title.length > 120 || !comment || comment.length > 1500) return res.status(400).json({ error: 'Provide a 1–5 rating, a title, and a review of at most 1500 characters.' })
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid product.' })
  try {
    const product = await Product.findOne({ _id: req.params.id, isActive: true })
    if (!product) return res.status(404).json({ error: 'Product not found.' })
    const [deliveredOrder, existingReview] = await Promise.all([
      Order.exists({ customer: req.user._id, status: 'delivered', items: { $elemMatch: { product: product._id } } }),
      Review.exists({ product: product._id, customer: req.user._id }),
    ])
    if (!deliveredOrder) return res.status(403).json({ error: 'You can review this product after it has been delivered.' })
    if (existingReview) return res.status(409).json({ error: 'You have already reviewed this product.' })
    const review = await Review.create({ product: product._id, customer: req.user._id, rating, title, comment, isPublished: true })
    await review.populate('customer', 'name')
    return res.status(201).json({ review: { ...review.toObject(), verifiedPurchase: true } })
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'You have already reviewed this product.' })
    return next(e)
  }
})
router.get('/profile', (req, res) => res.json({ user: { id: String(req.user._id), name: req.user.name, email: req.user.email } }))
router.patch('/profile', async (req, res, next) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (name.length < 2 || name.length > 100) return res.status(400).json({ error: 'Name must be 2–100 characters.' })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ error: 'Enter a valid email address.' })
  try { const user = await User.findByIdAndUpdate(req.user._id, { $set: { name, email } }, { new: true, runValidators: true }).select('name email'); return res.json({ user: { id: String(user._id), name: user.name, email: user.email } }) } catch (e) { if (e.code === 11000) return res.status(409).json({ error: 'That email address is already in use.' }); next(e) }
})
router.patch('/password', async (req, res, next) => {
  const { currentPassword, newPassword } = req.body || {}
  if (typeof currentPassword !== 'string' || !currentPassword || typeof newPassword !== 'string' || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/.test(newPassword)) return res.status(400).json({ error: 'Enter your current password and a new 12–128 character password with lowercase, uppercase, a number, and a symbol.' })
  try {
    const customer = await User.findOne({ _id: req.user._id, role: 'customer' }).select('+passwordHash')
    if (!customer?.passwordHash) return res.status(400).json({ error: 'This customer account does not have a password configured. Contact support.' })
    if (!await bcrypt.compare(currentPassword, customer.passwordHash)) return res.status(403).json({ error: 'Current password is incorrect.' })
    customer.passwordHash = await bcrypt.hash(newPassword, 12)
    await customer.save()
    return res.json({ message: 'Password updated successfully.' })
  } catch (e) { next(e) }
})

export default router
