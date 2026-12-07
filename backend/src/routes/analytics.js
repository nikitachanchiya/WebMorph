import { Router } from 'express'
import Order from '../models/Order.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth, requireRole('owner'))

function parseDate(value, fallback) {
  if (!value) return fallback
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

router.get('/revenue', async (request, response, next) => {
  const now = new Date()
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const from = parseDate(request.query.from, monthStart)
  const to = parseDate(request.query.to, now)

  if (!from || !to || from > to) {
    return response.status(400).json({ error: 'Provide valid from and to dates with from no later than to.' })
  }

  try {
    const [summary] = await Order.aggregate([
      { $match: { status: 'delivered', placedAt: { $gte: from, $lte: to } } },
      { $lookup: { from: 'payments', localField: '_id', foreignField: 'order', as: 'payments' } },
      { $unwind: '$payments' },
      { $match: { 'payments.status': 'succeeded' } },
      { $group: { _id: null, revenue: { $sum: '$payments.amount' }, completedOrders: { $sum: 1 } } },
      { $project: { _id: 0, revenue: { $round: ['$revenue', 2] }, completedOrders: 1 } },
    ])

    const usdRevenue = await Order.aggregate([
      { $match: { status: 'delivered', currency: 'USD', placedAt: { $gte: from, $lte: to } } },
      { $lookup: { from: 'payments', localField: '_id', foreignField: 'order', as: 'payments' } },
      { $unwind: '$payments' },
      { $match: { 'payments.status': 'succeeded', 'payments.currency': 'USD' } },
      { $group: { _id: null, revenue: { $sum: '$payments.amount' }, completedOrders: { $sum: 1 } } },
    ])

    return response.json({
      from: from.toISOString(),
      to: to.toISOString(),
      revenue: summary?.revenue ?? 0,
      completedOrders: summary?.completedOrders ?? 0,
      legacyUsdRevenue: usdRevenue[0]?.revenue ?? 0,
      legacyUsdOrders: usdRevenue[0]?.completedOrders ?? 0,
      currency: 'INR',
      rule: 'Revenue includes succeeded payments for delivered orders only; pending, failed, refunded, and cancelled orders are excluded. legacyUsdRevenue must be converted at the approved migration rate before combining.',
    })
  } catch (error) {
    return next(error)
  }
})

export default router
