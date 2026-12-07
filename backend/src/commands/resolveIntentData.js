import mongoose from 'mongoose'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import Review from '../models/Review.js'
import { customerOrderScope } from '../utils/customerOrderScope.js'
import { productImageUrl } from '../utils/productImage.js'

function utcDayRange(now = new Date()) {
  const from = new Date(now)
  from.setUTCHours(0, 0, 0, 0)
  const to = new Date(from)
  to.setUTCDate(to.getUTCDate() + 1)
  return { from, to }
}

function utcMonthRange(now = new Date()) {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
  return { from, to }
}

async function ownerSales(user, range, page = 0, entityIds = null) {
  const [paymentSummary] = await Payment.aggregate([
    { $match: { status: 'succeeded', currency: 'INR' } },
    { $lookup: { from: 'orders', localField: 'order', foreignField: '_id', as: 'order' } },
    { $unwind: '$order' },
    { $match: { 'order.owner': user._id, 'order.placedAt': { $gte: range.from, $lt: range.to } } },
    { $group: { _id: null, revenue: { $sum: '$amount' }, orders: { $sum: 1 } } },
  ])
  const recentOrders = await Order.find({ owner: user._id, placedAt: { $gte: range.from, $lt: range.to }, ...(entityIds ? { _id: { $in: entityIds } } : {}) })
    .sort({ placedAt: -1 }).skip(page * 5).limit(5).select('orderNumber customer totalAmount status placedAt')
    .populate('customer', 'name').lean()
  return { revenue: paymentSummary?.revenue || 0, paidOrders: paymentSummary?.orders || 0, recentOrders, currency: 'INR' }
}

export async function resolveIntentData(intentId, user, now = new Date(), options = {}) {
  const { page = 0, entityIds = null, lowestStock = false } = options
  const selected = entityIds?.length ? { _id: { $in: entityIds } } : {}
  if (user.role === 'owner') {
    if (intentId === 'today-sales') return ownerSales(user, utcDayRange(now), page, entityIds)
    if (intentId === 'monthly-revenue') return ownerSales(user, utcMonthRange(now), page, entityIds)
    if (intentId === 'low-stock') {
      const products = await Product.find({ ...selected, owner: user._id, isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
        .sort({ stock: 1, name: 1 }).skip(lowestStock ? 0 : page * 50).limit(lowestStock ? 1 : 50).select('name sku price stock lowStockThreshold imageUrl')
        .populate('category', 'name').lean()
      return { products }
    }
    if (intentId === 'pending-orders') {
      const orders = await Order.find({ ...selected, owner: user._id, status: 'pending' }).sort({ placedAt: -1 }).skip(page * 50).limit(50)
        .select('orderNumber customer totalAmount status placedAt').populate('customer', 'name email').lean()
      return { orders }
    }
    if (intentId === 'recent-orders') {
      const orders = await Order.find({ ...selected, owner: user._id }).sort({ placedAt: -1 }).skip(page * 50).limit(50)
        .select('orderNumber customer totalAmount status placedAt').populate('customer', 'name email').lean()
      return { orders }
    }
    if (intentId === 'recent-customers') {
      const entityMatch = entityIds?.length ? [{ $match: { customer: { $in: entityIds.map(id => new mongoose.Types.ObjectId(id)) } } }] : []
      const activity = await Order.aggregate([
        { $match: { owner: user._id } },
        { $group: { _id: '$customer', lastOrderAt: { $max: '$placedAt' }, orderCount: { $sum: 1 } } },
        ...entityMatch,
        { $sort: { lastOrderAt: -1 } }, { $skip: page * 50 }, { $limit: 50 },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'customer' } },
        { $unwind: '$customer' },
        { $match: { 'customer.role': 'customer', 'customer.isActive': true } },
        { $project: { _id: '$customer._id', name: '$customer.name', email: '$customer.email', lastOrderAt: 1, orderCount: 1 } },
      ])
      return { customers: activity }
    }
  }
  if (user.role === 'customer' && intentId === 'recent-orders') {
    const orders = await Order.find({ ...customerOrderScope(user), ...selected }).sort({ placedAt: -1 }).skip(page * 50).limit(50)
      .populate('items.product', 'name sku imageUrl').lean()
    return { orders }
  }
  if (user.role === 'customer' && intentId === 'my-wishlist') {
    const customer = await User.findOne({ _id: user._id, role: 'customer' }).select('wishlist')
      .populate({ path: 'wishlist', match: entityIds?.length ? { _id: { $in: entityIds } } : {}, select: 'name sku description imageUrl category price stock isActive', populate: { path: 'category', select: 'name slug' } }).lean()
    const wishlist = customer?.wishlist || []
    wishlist.forEach(product => { product.imageUrl = productImageUrl(product) })
    return { wishlist }
  }
  if (user.role === 'customer' && intentId === 'browse-products') {
    const storeOwner = await Product.findOne({ isActive: true }).select('owner').sort({ createdAt: -1 }).lean()
    const ownerId = storeOwner?.owner
    const products = await Product.find({ ...selected, isActive: true, stock: { $gt: 0 }, ...(ownerId ? { owner: ownerId } : {}) })
      .populate('category', 'name slug').sort({ createdAt: -1 }).skip(page * 100).limit(100).lean()
    const ratings = products.length ? await Review.aggregate([
      { $match: { isPublished: true, product: { $in: products.map(product => product._id) } } },
      { $group: { _id: '$product', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
    ]) : []
    const ratingsByProduct = new Map(ratings.map(row => [String(row._id), row]))
    products.forEach(product => {
      product.imageUrl = productImageUrl(product)
      const rating = ratingsByProduct.get(String(product._id))
      product.averageRating = rating ? Number(rating.averageRating.toFixed(1)) : null
      product.reviewCount = rating?.reviewCount || 0
    })
    return { products }
  }
  return null
}
