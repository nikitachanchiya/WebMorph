import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Product from '../models/Product.js'

const rate = Number(process.env.USD_TO_INR_RATE)
const apply = process.argv.includes('--apply')

async function migrate() {
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('Set USD_TO_INR_RATE to an approved conversion rate before running this migration.')
  await connectDatabase()

  const usdOrders = await Order.find({ currency: 'USD' }).select('_id items seedKey subtotal tax shipping totalAmount').lean()
  const migratableOrders = usdOrders.filter(order => !String(order.seedKey || '').startsWith('webmorph-demo:v1:'))
  const orderIds = migratableOrders.map(order => order._id)
  const paymentFilter = { order: { $in: orderIds }, currency: 'USD' }
  const productIds = [...new Set(migratableOrders.flatMap(order => order.items.map(item => String(item.product))))]
  const demoProductIds = await Order.distinct('items.product', { seedKey: /^webmorph-demo:v1:/ })
  const safeProductIds = productIds.map(id => new mongoose.Types.ObjectId(id)).filter(id => !demoProductIds.some(demoId => demoId.equals(id)))
  const sharedDemoProductCount = productIds.length - safeProductIds.length
  const usdOrderIds = new Set(orderIds.map(String))
  const mixedCurrencyOrderCount = await Order.countDocuments({ seedKey: { $not: /^webmorph-demo:v1:/ }, items: { $elemMatch: { product: { $in: productIds } } }, currency: 'INR' })
  const counts = {
    orders: migratableOrders.length,
    payments: await Payment.countDocuments(paymentFilter),
    orderItems: migratableOrders.reduce((sum, order) => sum + order.items.length, 0),
    productsEligibleForPriceConversion: await Product.countDocuments({ _id: { $in: safeProductIds } }),
    sharedWithPreservedDemoCatalog: sharedDemoProductCount,
    mixedCurrencyOrderCount,
    preservedDemoUsdOrders: usdOrders.length - migratableOrders.length,
    preservedDemoUsdPayments: await Payment.countDocuments({ currency: 'USD', order: { $in: await Order.distinct('_id', { seedKey: /^webmorph-demo:v1:/, currency: 'USD' }) } }),
  }
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', rate, matched: counts }, null, 2))
  if (!apply) return
  if (mixedCurrencyOrderCount) throw new Error(`Found ${mixedCurrencyOrderCount} INR orders sharing products with USD orders. Resolve mixed currency manually before applying.`)

  const convertedTotals = new Map()
  for (const order of migratableOrders) {
    const items = order.items.map(item => ({
      ...item,
      unitPrice: Number((item.unitPrice * rate).toFixed(2)),
      lineTotal: Number((item.lineTotal * rate).toFixed(2)),
    }))
    const subtotal = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2))
    const tax = Number((order.tax * rate).toFixed(2))
    const shipping = Number((order.shipping * rate).toFixed(2))
    const totalAmount = Number((subtotal + tax + shipping).toFixed(2))
    convertedTotals.set(String(order._id), totalAmount)
    await Order.updateOne({ _id: order._id, currency: 'USD' }, { $set: { items, subtotal, tax, shipping, totalAmount, currency: 'INR' } })
  }
  const usdPayments = await Payment.find(paymentFilter).select('_id order amount').lean()
  for (const payment of usdPayments) {
    const amount = convertedTotals.get(String(payment.order)) ?? Number((payment.amount * rate).toFixed(2))
    await Payment.updateOne({ _id: payment._id, currency: 'USD' }, { $set: { amount, currency: 'INR' } })
  }
  await Product.updateMany({ _id: { $in: safeProductIds } }, [{ $set: { price: { $multiply: ['$price', rate] } } }])
  console.log('Currency migration completed. Verify the INR totals in Atlas before opening the store.')
}

migrate().catch(error => { console.error(`Currency migration failed: ${error.message}`); process.exitCode = 1 }).finally(async () => { await mongoose.disconnect() })
