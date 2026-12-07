import { Router } from 'express'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import Category from '../models/Category.js'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Product from '../models/Product.js'
import Review from '../models/Review.js'
import SupportRequest from '../models/SupportRequest.js'
import User from '../models/User.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { productImageUrl } from '../utils/productImage.js'

const router = Router()
router.use(requireAuth, requireRole('owner'))

function validId(value) { return mongoose.isValidObjectId(value) }
function productInput(body) {
  const { name, sku, description, category, price, stock, lowStockThreshold, imageUrl } = body || {}
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > 140) return 'Product name must be 2–140 characters.'
  if (typeof sku !== 'string' || !/^[\w-]{2,40}$/.test(sku.trim())) return 'SKU must be 2–40 letters, numbers, underscores, or hyphens.'
  if (typeof description !== 'string' || !description.trim() || description.length > 1200) return 'Product description is required and must be at most 1200 characters.'
  if (typeof imageUrl !== 'string' || imageUrl.length > 1000 || !/^https:\/\//i.test(imageUrl)) return 'Provide a product image using a secure HTTPS URL.'
  if (!validId(category)) return 'Choose a valid category.'
  if (!Number.isFinite(price) || price <= 0 || price > 1000000) return 'Enter a product price greater than ₹0 and no more than ₹10,00,000.'
  if (!Number.isInteger(stock) || stock < 0) return 'Stock must be a nonnegative whole number.'
  if (lowStockThreshold !== undefined && (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0)) return 'Low-stock threshold must be a nonnegative whole number.'
  return null
}
function productFields(body) {
  return {
    name: body.name.trim(),
    sku: body.sku.trim().toUpperCase(),
    description: body.description.trim(),
    imageUrl: body.imageUrl.trim(),
    category: body.category,
    price: body.price,
    stock: body.stock,
    lowStockThreshold: body.lowStockThreshold ?? 10,
  }
}

router.get('/dashboard', async (_req, res, next) => {
  try {
    const since = new Date(Date.now() - 7 * 86400000)
    const [products, customers, orderStats, revenue, recentOrders, recentCustomers, trend, reviews] = await Promise.all([
      Product.countDocuments({ owner: _req.user._id, isActive: true }),
      Order.distinct('customer', { owner: _req.user._id }),
      Order.aggregate([{ $match: { owner: _req.user._id } }, { $group: { _id: null, total: { $sum: 1 }, pending: { $sum: { $cond: [{ $in: ['$status', ['pending', 'processing']] }, 1, 0] } } } }]),
      Payment.aggregate([{ $match: { status: 'succeeded', currency: 'INR' } }, { $lookup: { from: 'orders', localField: 'order', foreignField: '_id', as: 'order' } }, { $unwind: '$order' }, { $match: { 'order.owner': _req.user._id } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Order.find({ owner: _req.user._id }).sort({ placedAt: -1 }).limit(6).populate('customer', 'name email').lean(),
      Order.aggregate([{ $match: { owner: _req.user._id } }, { $group: { _id: '$customer', lastOrder: { $max: '$placedAt' } } }, { $sort: { lastOrder: -1 } }, { $limit: 5 }, { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'customer' } }, { $unwind: '$customer' }, { $project: { _id: '$customer._id', name: '$customer.name', email: '$customer.email' } }]),
      Order.aggregate([{ $match: { owner: _req.user._id, status: 'delivered', currency: 'INR', placedAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$placedAt' } }, total: { $sum: '$totalAmount' } } }, { $sort: { _id: 1 } }]),
      Review.countDocuments({ isPublished: true, product: { $in: await Product.find({ owner: _req.user._id }).distinct('_id') } }),
    ])
    const inventory = await Product.aggregate([{ $match: { owner: _req.user._id, isActive: true } }, { $group: { _id: null, units: { $sum: '$stock' }, low: { $sum: { $cond: [{ $lte: ['$stock', '$lowStockThreshold'] }, 1, 0] } } } }])
    const legacyUsdRevenue = await Payment.aggregate([{ $match: { status: 'succeeded', currency: 'USD' } }, { $lookup: { from: 'orders', localField: 'order', foreignField: '_id', as: 'order' } }, { $unwind: '$order' }, { $match: { 'order.owner': _req.user._id, 'order.seedKey': /^webmorph-demo:v1:/ } }, { $group: { _id: null, total: { $sum: '$amount' } } }])
    res.json({ stats: { products, customers: customers.length, orders: orderStats[0]?.total || 0, pendingOrders: orderStats[0]?.pending || 0, revenue: revenue[0]?.total || 0, legacyUsdRevenue: legacyUsdRevenue[0]?.total || 0, inventoryUnits: inventory[0]?.units || 0, lowStock: inventory[0]?.low || 0, reviews }, trend: trend.map(x => ({ day: x._id.slice(5), value: x.total })), recentOrders, recentCustomers })
  } catch (error) { next(error) }
})

router.get('/categories', async (_req, res, next) => { try { res.json({ categories: await Category.find({ owner: _req.user._id, isActive: true }).sort({ name: 1 }).lean() }) } catch (e) { next(e) } })
router.get('/profile', (req, res) => res.json({ user: { id: String(req.user._id), name: req.user.name, email: req.user.email } }))
router.patch('/profile', async (req, res, next) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (name.length < 2 || name.length > 100) return res.status(400).json({ error: 'Name must be 2–100 characters.' })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ error: 'Enter a valid email address.' })
  try {
    const user = await User.findOneAndUpdate({ _id: req.user._id, role: 'owner' }, { $set: { name, email } }, { new: true, runValidators: true }).select('name email')
    return res.json({ user: { id: String(user._id), name: user.name, email: user.email } })
  } catch (e) { if (e.code === 11000) return res.status(409).json({ error: 'That email address is already in use.' }); next(e) }
})
router.patch('/password', async (req, res, next) => {
  const { currentPassword, newPassword } = req.body || {}
  if (typeof currentPassword !== 'string' || !currentPassword || typeof newPassword !== 'string' || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/.test(newPassword)) return res.status(400).json({ error: 'Enter your current password and a new 12–128 character password with lowercase, uppercase, a number, and a symbol.' })
  try {
    const user = await User.findOne({ _id: req.user._id, role: 'owner' }).select('+passwordHash')
    if (!user.passwordHash) return res.status(400).json({ error: 'This owner account does not have a password configured. Contact an administrator.' })
    if (!await bcrypt.compare(currentPassword, user.passwordHash)) return res.status( currentPassword ? 403 : 400).json({ error: 'Current password is incorrect.' })
    user.passwordHash = await bcrypt.hash(newPassword, 12)
    await user.save()
    return res.json({ message: 'Password updated successfully.' })
  } catch (e) { next(e) }
})
router.post('/support', async (req, res, next) => {
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : ''
  const topic = typeof req.body?.topic === 'string' ? req.body.topic : ''
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : ''
  if (subject.length < 4 || subject.length > 120 || !['Products', 'Orders', 'Payments', 'Account', 'Other'].includes(topic) || message.length < 20 || message.length > 4000) return res.status(400).json({ error: 'Provide a subject, support topic, and message between 20 and 4000 characters.' })
  try {
    const ticket = await SupportRequest.create({ owner: req.user._id, subject, topic, message })
    return res.status(201).json({ ticket: { id: String(ticket._id), status: ticket.status, createdAt: ticket.createdAt } })
  } catch (e) { next(e) }
})
router.get('/search', async (req, res, next) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : ''
  if (query.length < 2) return res.json({ results: [] })
  const term = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  try {
    const customerIds = await Order.distinct('customer', { owner: req.user._id })
    const [products, orders, customers] = await Promise.all([
      Product.find({ owner: req.user._id, isActive: true, $or: [{ name: term }, { sku: term }] }).select('name sku category').populate('category', 'name').limit(3).lean(),
      Order.find({ owner: req.user._id, $or: [{ orderNumber: term }, { status: term }] }).select('orderNumber status customer').populate('customer', 'name').sort({ placedAt: -1 }).limit(3).lean(),
      customerIds.length ? User.find({ _id: { $in: customerIds }, role: 'customer', $or: [{ name: term }, { email: term }] }).select('name email').limit(3).lean() : [],
    ])
    const results = [
      ...products.map(product => ({ kind: 'Product', title: product.name, detail: `${product.category?.name || 'Product'} · ${product.sku}`, page: 'Products' })),
      ...orders.map(order => ({ kind: 'Order', title: order.orderNumber, detail: `${order.customer?.name || 'Customer'} · ${order.status}`, page: 'Orders' })),
      ...customers.map(customer => ({ kind: 'Customer', title: customer.name, detail: customer.email, page: 'Customers' })),
    ]
    return res.json({ results: results.slice(0, 7) })
  } catch (e) { next(e) }
})
router.get('/products', async (_req, res, next) => { try { const products = await Product.find({ owner: _req.user._id, isActive: true }).populate('category', 'name slug').sort({ name: 1 }).lean(); products.forEach(product => { product.imageUrl = productImageUrl(product) }); res.json({ products }) } catch (e) { next(e) } })
router.post('/products', async (req, res, next) => {
  const error = productInput(req.body); if (error) return res.status(400).json({ error })
  try {
    const category = await Category.findOne({ _id: req.body.category, owner: req.user._id, isActive: true })
    if (!category) return res.status(400).json({ error: 'Choose a category in your store.' })
    const product = await Product.create({ ...productFields(req.body), owner: req.user._id })
    return res.status(201).json({ product: await product.populate('category', 'name slug') })
  } catch (e) { if (e.code === 11000) return res.status(409).json({ error: 'That SKU is already in use.' }); next(e) }
})
router.patch('/products/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid product.' })
  const error = productInput(req.body); if (error) return res.status(400).json({ error })
  try {
    const category = await Category.findOne({ _id: req.body.category, owner: req.user._id, isActive: true })
    if (!category) return res.status(400).json({ error: 'Choose a category in your store.' })
    const product = await Product.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, { $set: productFields(req.body) }, { new: true, runValidators: true }).populate('category', 'name slug')
    if (!product) return res.status(404).json({ error: 'Product not found.' })
    return res.json({ product })
  } catch (e) { if (e.code === 11000) return res.status(409).json({ error: 'That SKU is already in use.' }); next(e) }
})
router.delete('/products/:id', async (req, res, next) => { try { const product = await Product.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, { isActive: false }, { new: true }); if (!product) return res.status(404).json({ error: 'Product not found.' }); res.json({ message: 'Product archived.' }) } catch (e) { next(e) } })

router.get('/orders', async (req, res, next) => { try { const orders = await Order.find({ owner: req.user._id }).sort({ placedAt: -1 }).limit(200).populate('customer', 'name email').lean(); res.json({ orders }) } catch (e) { next(e) } })
router.patch('/orders/:id', async (req, res, next) => { const allowed = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']; if (!allowed.includes(req.body?.status)) return res.status(400).json({ error: 'Choose a valid order status.' }); try { const order = await Order.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, { status: req.body.status }, { new: true, runValidators: true }); if (!order) return res.status(404).json({ error: 'Order not found.' }); res.json({ order }) } catch (e) { next(e) } })
router.get('/payments', async (req, res, next) => { try { const orders = await Order.find({ owner: req.user._id }).select('_id'); const payments = await Payment.find({ order: { $in: orders.map(o => o._id) } }).populate('order', 'orderNumber status placedAt').populate('customer', 'name email').sort({ createdAt: -1 }).limit(200).lean(); res.json({ payments }) } catch (e) { next(e) } })
router.get('/customers', async (req, res, next) => { try { const customers = await User.aggregate([{ $match: { role: 'customer', isActive: true } }, { $lookup: { from: 'orders', let: { customerId: '$_id' }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ['$customer', '$$customerId'] }, { $eq: ['$owner', req.user._id] }] } } }, { $group: { _id: null, count: { $sum: 1 }, spend: { $sum: '$totalAmount' } } }], as: 'activity' } }, { $project: { name: 1, email: 1, createdAt: 1, orders: { $ifNull: [{ $arrayElemAt: ['$activity.count', 0] }, 0] }, spend: { $ifNull: [{ $arrayElemAt: ['$activity.spend', 0] }, 0] } } }, { $sort: { orders: -1, name: 1 } }, { $limit: 200 }]); res.json({ customers }) } catch (e) { next(e) } })
router.get('/reviews', async (req, res, next) => {
  try {
    const products = await Product.find({ owner: req.user._id }).distinct('_id')
    const reviews = await Review.find({ product: { $in: products } }).populate('product', 'name sku').populate('customer', 'name').sort({ createdAt: -1 }).limit(200).lean()
    const customerIds = reviews.map(review => review.customer?._id).filter(Boolean)
    const productIds = reviews.map(review => review.product?._id).filter(Boolean)
    const verifiedPairs = customerIds.length && productIds.length
      ? await Order.aggregate([
          { $match: { owner: req.user._id, status: 'delivered', customer: { $in: customerIds }, 'items.product': { $in: productIds } } },
          { $unwind: '$items' },
          { $match: { 'items.product': { $in: productIds } } },
          { $group: { _id: { customer: '$customer', product: '$items.product' } } },
        ])
      : []
    const verified = new Set(verifiedPairs.map(pair => `${pair._id.customer}:${pair._id.product}`))
    res.json({ reviews: reviews.map(review => ({ ...review, verifiedPurchase: Boolean(review.customer?._id && review.product?._id && verified.has(`${review.customer._id}:${review.product._id}`)) })) })
  } catch (e) { next(e) }
})
router.get('/analytics', async (req, res, next) => { try { const [revenue, legacyUsdRevenue, statuses] = await Promise.all([Order.aggregate([{ $match: { owner: req.user._id, currency: 'INR' } }, { $lookup: { from: 'payments', localField: '_id', foreignField: 'order', as: 'payment' } }, { $unwind: '$payment' }, { $match: { 'payment.status': 'succeeded', 'payment.currency': 'INR' } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$placedAt' } }, revenue: { $sum: '$payment.amount' }, orders: { $sum: 1 } } }, { $sort: { _id: 1 } }]), Order.aggregate([{ $match: { owner: req.user._id, currency: 'USD' } }, { $lookup: { from: 'payments', localField: '_id', foreignField: 'order', as: 'payment' } }, { $unwind: '$payment' }, { $match: { 'payment.status': 'succeeded', 'payment.currency': 'USD' } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$placedAt' } }, revenue: { $sum: '$payment.amount' }, orders: { $sum: 1 } } }, { $sort: { _id: 1 } }]), Order.aggregate([{ $match: { owner: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }])]); res.json({ currency: 'INR', revenue, legacyUsdRevenue, statuses }) } catch (e) { next(e) } })

export default router
