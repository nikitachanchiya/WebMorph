import 'dotenv/config'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import app from '../app.js'
import { connectDatabase } from '../config/database.js'
import { authCookieName } from '../middleware/auth.js'
import User from '../models/User.js'
import Product from '../models/Product.js'
import Order from '../models/Order.js'
import Review from '../models/Review.js'
import Category from '../models/Category.js'
import SupportRequest from '../models/SupportRequest.js'

const createdUserIds = []
let testCategoryId
let testProductId
let testProductTwoId
let testOrderId
let testSupportId
let server

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function authCookie(user) {
  const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, {
    expiresIn: '5m', issuer: 'webmorph-api', audience: 'webmorph-app',
  })
  return `${authCookieName()}=${token}`
}

async function request(path, user, options = {}) {
  return fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    ...options,
    headers: { Cookie: authCookie(user), ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
  })
}

async function run() {
  await connectDatabase()
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const customers = await User.create([
    { name: 'Temporary Audit Customer A', email: `wm-check-a-${nonce}@example.invalid`, passwordHash: await bcrypt.hash('ValidCustomerA!Password57', 10), role: 'customer', isActive: true },
    { name: 'Temporary Audit Customer B', email: `wm-check-b-${nonce}@example.invalid`, passwordHash: await bcrypt.hash('ValidCustomerB!Password57', 10), role: 'customer', isActive: true },
  ])
  createdUserIds.push(...customers.map(customer => customer._id))
  const [customerA, customerB] = customers
  const owner = await User.create({ name: 'Temporary WebMorph Audit Owner', email: `wm-check-owner-${nonce}@example.invalid`, passwordHash: await bcrypt.hash('ValidInitial!Password57', 10), role: 'owner', isActive: true })
  createdUserIds.push(owner._id)
  const category = await Category.create({ name: 'Audit Products', slug: `audit-products-${nonce}`, owner: owner._id, isActive: true })
  testCategoryId = category._id
  server = app.listen(0, '127.0.0.1')
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject) })

  let response = await request('/api/owner/profile', owner)
  assert(response.status === 200, 'Owner profile settings could not be loaded.')
  response = await request('/api/owner/profile', owner, { method: 'PATCH', body: JSON.stringify({ name: 'Temporary Audit Owner Updated', email: `wm-check-owner-updated-${nonce}@example.invalid` }) })
  assert(response.status === 200, 'Owner profile settings could not be saved.')
  response = await request('/api/owner/password', owner, { method: 'PATCH', body: JSON.stringify({ currentPassword: 'ValidInitial!Password57', newPassword: 'ChangedOwner!Password68' }) })
  assert(response.status === 200, 'Owner password could not be changed securely.')
  const updatedOwner = await User.findById(owner._id).select('+passwordHash')
  assert(await bcrypt.compare('ChangedOwner!Password68', updatedOwner.passwordHash), 'Owner password hash was not updated.')

  response = await request('/api/customer/password', customerA, { method: 'PATCH', body: JSON.stringify({ currentPassword: 'incorrect', newPassword: 'ChangedCustomerA!Password68' }) })
  assert(response.status === 403, 'Customer password update accepted an incorrect current password.')
  response = await request('/api/customer/password', customerA, { method: 'PATCH', body: JSON.stringify({ currentPassword: 'ValidCustomerA!Password57', newPassword: 'weak' }) })
  assert(response.status === 400, 'Customer password update accepted a password that did not meet the requirements.')
  response = await request('/api/customer/password', owner, { method: 'PATCH', body: JSON.stringify({ currentPassword: 'ValidInitial!Password57', newPassword: 'ChangedCustomerA!Password68' }) })
  assert(response.status === 403, 'Owner accessed the customer password update endpoint.')
  response = await request('/api/customer/password', customerB, { method: 'PATCH', body: JSON.stringify({ currentPassword: 'ValidCustomerA!Password57', newPassword: 'ChangedCustomerA!Password68', customerId: String(customerA._id) }) })
  assert(response.status === 403, 'Customer B changed Customer A password using a supplied customer ID.')
  response = await request('/api/customer/password', customerA, { method: 'PATCH', body: JSON.stringify({ currentPassword: 'ValidCustomerA!Password57', newPassword: 'ChangedCustomerA!Password68' }) })
  const customerPasswordResponse = await response.json()
  assert(response.status === 200 && !('password' in customerPasswordResponse) && !('passwordHash' in customerPasswordResponse), 'Customer password update did not return a safe success response.')
  const updatedCustomerA = await User.findById(customerA._id).select('+passwordHash')
  const unchangedCustomerB = await User.findById(customerB._id).select('+passwordHash')
  assert(await bcrypt.compare('ChangedCustomerA!Password68', updatedCustomerA.passwordHash), 'Customer password hash was not updated.')
  assert(await bcrypt.compare('ValidCustomerB!Password57', unchangedCustomerB.passwordHash), 'Changing Customer A password modified another customer account.')

  response = await request('/api/owner/support', owner, { method: 'POST', body: JSON.stringify({ subject: 'Audit support request', topic: 'Products', message: 'This temporary request checks persisted support form submission.' }) })
  assert(response.status === 201, 'Support request form did not submit.')
  testSupportId = (await response.json()).ticket.id
  assert(await SupportRequest.exists({ _id: testSupportId, owner: owner._id, status: 'open' }), 'Support request was not stored for the signed-in owner.')

  const productPayload = { name: `Audit Speaker ${nonce}`, sku: `AUDIT-${nonce}`.toUpperCase(), description: 'Temporary integration product for creation and customer catalogue checks.', imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e', category: String(category._id), price: 2499, stock: 1, lowStockThreshold: 2 }
  response = await fetch(`http://127.0.0.1:${server.address().port}/api/commands`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ command: 'Show today’s sales', role: 'owner' }) })
  assert(response.status === 401, 'Unauthenticated request accessed the command endpoint.')
  response = await request('/api/owner/products', owner, { method: 'POST', body: JSON.stringify({ ...productPayload, owner: String(customerA._id), isActive: false, seedKey: 'attacker-controlled' }) })
  assert(response.status === 201, 'Owner product creation API rejected a valid product.')
  testProductId = (await response.json()).product._id
  response = await request('/api/owner/products', owner, { method: 'POST', body: JSON.stringify({ ...productPayload, name: `${productPayload.name} Two`, sku: `${productPayload.sku}-2`, stock: 0 }) })
  assert(response.status === 201, 'Could not create a second temporary product for ambiguous-result testing.')
  testProductTwoId = (await response.json()).product._id
  const product = await Product.findById(testProductId).select('_id name sku price owner isActive seedKey').lean()
  assert(product?.price === 2499 && String(product.owner) === String(owner._id) && product.isActive && !product.seedKey, 'Created product was not stored safely in MongoDB.')
  response = await request('/api/owner/products', owner, { method: 'POST', body: JSON.stringify(productPayload) })
  assert(response.status === 409, 'Duplicate product SKU was not rejected.')
  response = await request('/api/owner/search?q=Audit%20Speaker', owner)
  assert((await response.json()).results.some(result => result.title === product.name), 'Owner search did not return the created product.')
  response = await request('/api/owner/products', customerA)
  assert(response.status === 403, 'Customer accessed owner product APIs.')
  response = await request('/api/customer/catalog', customerA)
  assert((await response.json()).products.some(item => String(item._id) === String(product._id)), 'New in-stock product is not visible in the customer catalogue.')

  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'How much money did I make today?', role: 'customer' }) })
  const ownerCommand = await response.json()
  assert(response.status === 200 && ownerCommand.intent?.id === 'today-sales' && ownerCommand.navigation?.target === 'Dashboard' && ownerCommand.ui && ownerCommand.data?.currency === 'INR', 'Owner command did not return the structured, database-backed owner result or trusted JWT role was not used.')

  const ownerDefaults = await (await request('/api/commands/preferences', owner)).json()
  const customerADefaults = await (await request('/api/commands/preferences', customerA)).json()
  const customerBDefaults = await (await request('/api/commands/preferences', customerB)).json()
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Hide customer statistics.' }) })
  const ownerPreferenceCommand = await response.json()
  assert(response.status === 200 && ownerPreferenceCommand.preferenceUpdate?.preferences.visibleWidgets.includes('customers') === false, 'Owner natural-language dashboard customization was not applied.')
  const savedOwnerPreferences = await (await request('/api/commands/preferences', owner)).json()
  const untouchedCustomerPreferences = await (await request('/api/commands/preferences', customerA)).json()
  const ownerPreferencesInMongo = (await User.findById(owner._id).select('dashboardPreferences').lean()).dashboardPreferences
  assert(
    JSON.stringify(savedOwnerPreferences.preferences) === JSON.stringify(ownerPreferenceCommand.preferenceUpdate.preferences)
      && JSON.stringify(ownerPreferencesInMongo) === JSON.stringify(ownerPreferenceCommand.preferenceUpdate.preferences)
      && JSON.stringify(untouchedCustomerPreferences.preferences) === JSON.stringify(customerADefaults.preferences)
      && !savedOwnerPreferences.preferences.visibleWidgets.includes('customers')
      && !untouchedCustomerPreferences.preferences.visibleWidgets.some(key => ownerDefaults.preferences.visibleWidgets.includes(key) && !customerADefaults.preferences.visibleWidgets.includes(key)),
    'Owner preferences were not persisted independently from customer preferences.',
  )
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Show my orders first.' }) })
  const customerPreferenceCommand = await response.json()
  assert(response.status === 200 && customerPreferenceCommand.preferenceUpdate?.preferences.widgetOrder[0] === 'orders', 'Customer natural-language dashboard customization was not applied.')
  const savedCustomerPreferences = await (await request('/api/commands/preferences', customerA)).json()
  const untouchedCustomerBPreferences = await (await request('/api/commands/preferences', customerB)).json()
  const ownerPreferencesAfterCustomerUpdate = await (await request('/api/commands/preferences', owner)).json()
  const customerAPreferencesInMongo = (await User.findById(customerA._id).select('dashboardPreferences').lean()).dashboardPreferences
  assert(
    savedCustomerPreferences.preferences.widgetOrder[0] === 'orders'
      && JSON.stringify(customerAPreferencesInMongo) === JSON.stringify(customerPreferenceCommand.preferenceUpdate.preferences)
      && JSON.stringify(untouchedCustomerBPreferences.preferences) === JSON.stringify(customerBDefaults.preferences)
      && JSON.stringify(ownerPreferencesAfterCustomerUpdate.preferences) === JSON.stringify(ownerPreferenceCommand.preferenceUpdate.preferences),
    'Customer preferences were not isolated by authenticated account.',
  )
  response = await request('/api/commands/preferences', customerA, { method: 'PUT', body: JSON.stringify({ ...savedCustomerPreferences.preferences, customerId: String(customerB._id) }) })
  assert(response.status === 200, 'Customer preference update rejected its own valid settings when an irrelevant customerId was supplied.')
  response = await request('/api/commands/preferences', customerA, { method: 'PUT', body: JSON.stringify({ visibleWidgets: ['revenue'], widgetOrder: ['revenue'] }) })
  assert(response.status === 400, 'Customer preference API accepted an owner-only widget key.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Restore Default Dashboard' }) })
  assert(response.status === 200 && (await response.json()).preferenceUpdate?.preferences.visibleWidgets.join() === ownerDefaults.preferences.visibleWidgets.join(), 'Natural-language dashboard restore did not restore owner defaults.')
  response = await request('/api/commands/preferences', customerA, { method: 'PUT', body: JSON.stringify({ restoreDefaults: true }) })
  assert(response.status === 200 && (await response.json()).preferences.widgetOrder.join() === customerADefaults.preferences.widgetOrder.join(), 'Customer restore-defaults action failed.')

  for (const [actor, phrase, expectedIntent] of [
    [owner, "View today's sales", 'today-sales'],
    [owner, 'Check monthly revenue', 'monthly-revenue'],
    [owner, 'Find low-stock products', 'low-stock'],
    [owner, 'Review pending orders', 'pending-orders'],
    [owner, 'View recent customers', 'recent-customers'],
    [customerA, 'Browse products', 'browse-products'],
    [customerA, 'View recent orders', 'recent-orders'],
    [customerA, 'Track my order', 'recent-orders'],
    [customerA, 'Open wishlist', 'my-wishlist'],
  ]) {
    response = await request('/api/commands', actor, { method: 'POST', body: JSON.stringify({ command: phrase }) })
    const suggestionResult = await response.json()
    assert(response.status === 200 && suggestionResult.intent?.id === expectedIntent, `Suggested command “${phrase}” did not execute through the authenticated command endpoint.`)
  }

  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Who recently purchased something?', role: 'owner' }) })
  assert(response.status === 422, 'Customer was allowed to invoke an owner-only command by supplying a frontend role.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show my wishlist', role: 'customer' }) })
  assert(response.status === 422, 'Owner was allowed to invoke a customer-only command.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Show me my latest purchases', role: 'owner' }) })
  const customerCommandA = await response.json()
  assert(response.status === 200 && customerCommandA.intent?.id === 'recent-orders' && customerCommandA.navigation?.target === 'My orders', 'Customer recent-order intent did not return its structured result.')
  response = await request('/api/commands', customerB, { method: 'POST', body: JSON.stringify({ command: 'Show my recent orders' }) })
  const customerCommandB = await response.json()
  assert(response.status === 200 && customerCommandB.data?.orders?.length === 0, 'Customer command returned another customer’s order data.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Which items are running out?' }) })
  const lowStockCommand = await response.json()
  assert(response.status === 200 && lowStockCommand.data.products.some(item => String(item._id) === String(testProductId)), 'Low-stock command did not return the owner’s database products.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show their details' }) })
  assert(response.status === 422, 'Ambiguous follow-up with multiple products was guessed instead of clarified.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show low-stock products' }) })
  assert(response.status === 200, 'Could not restore a low-stock result before follow-up checks.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show their prices too' }) })
  const pricesFollowup = await response.json()
  assert(response.status === 200 && pricesFollowup.intent.id === 'low-stock' && pricesFollowup.data.products.some(item => String(item._id) === String(testProductId) && item.price === 2499), 'Owner product-price follow-up did not reuse the previous live low-stock results.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Which one has the lowest stock?' }) })
  const lowestStockFollowup = await response.json()
  assert(response.status === 200 && lowestStockFollowup.intent.id === 'low-stock' && lowestStockFollowup.data.products.length <= 1 && (!lowestStockFollowup.data.products.length || lowStockCommand.data.products.some(item => String(item._id) === String(lowestStockFollowup.data.products[0]._id))), 'Lowest-stock follow-up escaped the prior owner-scoped product result set.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'What orders are waiting for processing?' }) })
  const emptyPendingCommand = await response.json()
  assert(response.status === 200 && emptyPendingCommand.data.orders.length === 0, 'Pending-order command did not return a real empty state before orders exist.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show their prices too' }) })
  assert(response.status === 422, 'A new unrelated command did not replace the prior owner product context.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'What products have I saved?' }) })
  assert(response.status === 200 && response.status !== 422, 'Customer wishlist command was not recognized.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: "I want to see what's available" }) })
  const customerCatalogCommand = await response.json()
  assert(response.status === 200 && customerCatalogCommand.data.products.some(item => String(item._id) === String(testProductId)), 'Customer catalogue command did not return actual catalogue products.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'launch the moon' }) })
  const unsupportedResult = await response.json()
  assert(response.status === 422 && unsupportedResult.suggestions?.length, 'Unsupported natural-language command was not rejected with role-relevant examples.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Track the first one' }) })
  assert(response.status === 422, 'Follow-up without prior context was guessed instead of clarified.')
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show today sales and monthly revenue' }) })
  const clarification = await response.json()
  assert(response.status === 422 && clarification.clarification?.options?.length === 2, 'Ambiguous command did not return safe choices for clarification.')
  const editedPayload = { ...productPayload, category: String(category._id), price: 2799, owner: String(customerA._id), isActive: false, seedKey: 'attacker-controlled' }
  response = await request(`/api/owner/products/${product._id}`, owner, { method: 'PATCH', body: JSON.stringify(editedPayload) })
  const editedProduct = await Product.findById(product._id).select('price owner isActive seedKey')
  assert(response.status === 200 && editedProduct.price === 2799 && String(editedProduct.owner) === String(owner._id) && editedProduct.isActive && !editedProduct.seedKey, 'Product edit was not persisted safely.')
  product.price = 2799

  response = await request('/api/customer/wishlist', owner)
  assert(response.status === 403, 'Owner accessed customer wishlist APIs.')
  response = await request(`/api/customer/wishlist/${product._id}`, customerA, { method: 'POST', body: '{}' })
  assert(response.status === 200, 'Customer A could not save a product to the wishlist.')
  response = await request(`/api/customer/wishlist/${product._id}`, customerA, { method: 'POST', body: '{}' })
  assert(response.status === 200, 'Adding an existing wishlist item was not idempotent.')
  const wishlistA = await (await request('/api/customer/wishlist', customerA)).json()
  const wishlistB = await (await request('/api/customer/wishlist', customerB)).json()
  assert(wishlistA.wishlist.length === 1 && String(wishlistA.wishlist[0]._id) === String(product._id), 'Customer A wishlist did not contain its saved item exactly once.')
  assert(wishlistB.wishlist.length === 0, 'Customer B can see Customer A wishlist data.')
  const commandWishlistA = await (await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'What products have I saved?' }) })).json()
  const commandWishlistB = await (await request('/api/commands', customerB, { method: 'POST', body: JSON.stringify({ command: 'What products have I saved?', customerId: String(customerA._id) }) })).json()
  assert(commandWishlistA.data.wishlist.length === 1 && commandWishlistB.data.wishlist.length === 0, 'Command wishlist results were not isolated by authenticated customer.')

  response = await request('/api/commands/reset', customerB, { method: 'POST', body: '{}' })
  assert(response.status === 204, 'Could not reset Customer B context before cross-account wishlist follow-up check.')
  response = await request('/api/commands', customerB, { method: 'POST', body: JSON.stringify({ command: 'What about its price?', productId: String(testProductId), customerId: String(customerA._id) }) })
  assert(response.status === 422, 'Customer B reused Customer A wishlist context or supplied IDs in a follow-up.')

  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'What about its price?' }) })
  const wishlistPriceFollowup = await response.json()
  assert(response.status === 200 && wishlistPriceFollowup.intent.id === 'my-wishlist' && wishlistPriceFollowup.data.wishlist.length === 1 && String(wishlistPriceFollowup.data.wishlist[0]._id) === String(testProductId) && wishlistPriceFollowup.data.wishlist[0].price === 2799, 'Customer wishlist price follow-up did not reuse only the authenticated customer’s current saved product and price.')

  response = await request(`/api/customer/wishlist/${testProductId}`, customerA, { method: 'DELETE' })
  assert(response.status === 200, 'Could not remove Customer A wishlist item before stale-context validation.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'What about its price?', productId: String(testProductId) }) })
  const removedWishlistFollowup = await response.json()
  assert(response.status === 200 && removedWishlistFollowup.data.wishlist.length === 0, 'Wishlist follow-up returned a product no longer saved by the authenticated customer.')
  response = await request(`/api/customer/wishlist/${testProductId}`, customerA, { method: 'POST', body: '{}' })
  assert(response.status === 200, 'Could not restore the temporary wishlist fixture after stale-context validation.')

  const order = await Order.create({
    orderNumber: `WM-CHECK-${nonce}`, owner: owner._id, customer: customerA._id,
    items: [{ product: product._id, productName: product.name, sku: product.sku, quantity: 1, unitPrice: product.price, lineTotal: product.price }],
    subtotal: product.price, tax: 0, shipping: 0, totalAmount: product.price,
    currency: 'INR', status: 'processing', placedAt: new Date(),
  })
  testOrderId = order._id
  const customerOrdersA = await (await request('/api/customer/orders', customerA)).json()
  const customerOrdersB = await (await request('/api/customer/orders', customerB)).json()
  assert(customerOrdersA.orders.some(item => String(item._id) === String(order._id)) && customerOrdersB.orders.length === 0, 'Customer order data was not isolated.')
  const refreshedCustomerCommandA = await (await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Where is my package?' }) })).json()
  const refreshedCustomerCommandB = await (await request('/api/commands', customerB, { method: 'POST', body: JSON.stringify({ command: 'Show me my latest purchases', customerId: String(customerA._id) }) })).json()
  assert(refreshedCustomerCommandA.data.orders.some(item => String(item._id) === String(order._id)) && refreshedCustomerCommandB.data.orders.length === 0, 'Command endpoint did not isolate actual MongoDB order data by authenticated customer.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Track the first one' }) })
  const trackedFirstOrder = await response.json()
  assert(response.status === 200 && trackedFirstOrder.data.orders.length === 1 && String(trackedFirstOrder.data.orders[0]._id) === String(order._id), 'Customer could not track the first order from their authenticated order results.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Show its details' }) })
  const orderDetails = await response.json()
  assert(response.status === 200 && orderDetails.data.orders.length === 1 && String(orderDetails.data.orders[0]._id) === String(order._id), 'Order detail follow-up did not reuse the customer-scoped order.')
  response = await request('/api/commands/reset', customerA, { method: 'POST', body: '{}' })
  assert(response.status === 204, 'Authenticated command reset endpoint did not clear context.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Track the first one' }) })
  assert(response.status === 422, 'Explicit command reset left the prior order context active.')
  response = await request('/api/commands', customerB, { method: 'POST', body: JSON.stringify({ command: 'Track the first one' }) })
  assert(response.status === 422, 'Customer B inherited Customer A command context.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Go back' }) })
  assert(response.status === 200 && (await response.json()).reset === true, 'Go back did not clear command context and return the dashboard reset instruction.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Track the first one' }) })
  assert(response.status === 422, 'Go back left previous command context active.')
  await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Show my recent orders' }) })
  response = await request('/api/auth/logout', customerA, { method: 'POST', body: '{}' })
  assert(response.status === 200, 'Logout failed while clearing command context.')
  response = await request('/api/commands', customerA, { method: 'POST', body: JSON.stringify({ command: 'Track the first one' }) })
  assert(response.status === 422, 'Logout did not clear the customer’s previous command context.')
  response = await request(`/api/owner/orders/${order._id}`, owner, { method: 'PATCH', body: JSON.stringify({ status: 'pending' }) })
  assert(response.status === 200, 'Could not prepare a pending order for command-result verification.')
  const pendingCommandWithData = await (await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show pending orders' }) })).json()
  const recentOrdersCommand = await (await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show recent orders' }) })).json()
  const recentCustomersCommand = await (await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show recent customers' }) })).json()
  response = await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Show more recent customers' }) })
  const moreCustomersCommand = await response.json()
  assert(response.status === 200 && moreCustomersCommand.intent.id === 'recent-customers' && Array.isArray(moreCustomersCommand.data.customers), 'Owner could not request another page of recent customers.')
  const monthlyRevenueCommand = await (await request('/api/commands', owner, { method: 'POST', body: JSON.stringify({ command: 'Analyze monthly revenue' }) })).json()
  assert(pendingCommandWithData.data.orders.some(item => String(item._id) === String(order._id)), 'Pending-order command omitted the matching owner order.')
  assert(recentOrdersCommand.data.orders.some(item => String(item._id) === String(order._id)), 'Recent-orders command omitted the matching owner order.')
  assert(recentCustomersCommand.data.customers.some(item => String(item._id) === String(customerA._id)), 'Recent-customers command omitted the customer who ordered.')
  assert(typeof monthlyRevenueCommand.data.revenue === 'number' && monthlyRevenueCommand.data.currency === 'INR', 'Monthly revenue command did not return its structured real-data fields.')

  for (const status of ['pending', 'processing', 'shipped', 'cancelled']) {
    response = await request(`/api/owner/orders/${order._id}`, owner, { method: 'PATCH', body: JSON.stringify({ status }) })
    assert(response.status === 200, `Owner could not set the test order to ${status}.`)
    response = await request(`/api/customer/products/${product._id}/reviews`, customerA, { method: 'POST', body: JSON.stringify({ rating: 5, title: 'Test review', comment: 'Test feedback', customer: String(customerB._id), status: 'delivered' }) })
    assert(response.status === 403, `Review submission was allowed while order status was ${status}.`)
  }
  response = await request(`/api/customer/products/${product._id}/reviews`, owner, { method: 'POST', body: JSON.stringify({ rating: 5, title: 'Owner review', comment: 'Owner should not review for a customer.' }) })
  assert(response.status === 403, 'Owner was able to submit a customer review.')
  response = await request(`/api/owner/orders/${order._id}`, owner, { method: 'PATCH', body: JSON.stringify({ status: 'delivered' }) })
  assert(response.status === 200, 'Owner could not mark the test order delivered.')
  response = await request(`/api/customer/products/${product._id}/reviews`, customerA, { method: 'POST', body: JSON.stringify({ rating: 5, title: 'Test review', comment: 'Test feedback' }) })
  assert(response.status === 201, 'Review submission was not allowed after delivery.')
  assert((await response.json()).review.verifiedPurchase === true, 'New delivered-order review was not labeled verified.')
  response = await request(`/api/customer/products/${product._id}/reviews`, customerA, { method: 'POST', body: JSON.stringify({ rating: 5, title: 'Duplicate review', comment: 'Duplicate feedback' }) })
  assert(response.status === 409, 'Duplicate review submission was not blocked.')
  response = await request(`/api/customer/products/${product._id}/reviews`, customerB, { method: 'POST', body: JSON.stringify({ rating: 5, title: 'Unauthorized review', comment: 'No order' }) })
  assert(response.status === 403, 'Customer B reviewed a product without a delivered order.')
  const detail = await (await request(`/api/customer/products/${product._id}`, customerA)).json()
  const ownReview = detail.reviews.find(review => String(review.customer?._id) === String(customerA._id))
  assert(ownReview?.verifiedPurchase === true && detail.reviewEligibility.alreadyReviewed, 'Verified review state was not returned to its author.')
  const ownerReviews = await (await request('/api/owner/reviews', owner)).json()
  assert(ownerReviews.reviews.some(review => String(review.customer?._id) === String(customerA._id) && String(review.product?._id) === String(product._id) && review.verifiedPurchase), 'Owner review list did not mark the delivered purchase as verified.')

  response = await request(`/api/customer/wishlist/${product._id}`, customerA, { method: 'DELETE' })
  assert(response.status === 200, 'Customer A could not remove the saved product.')
  assert((await (await request('/api/customer/wishlist', customerA)).json()).wishlist.length === 0, 'Wishlist removal did not persist.')
  assert((await (await request('/api/customer/wishlist', customerB)).json()).wishlist.length === 0, 'Customer B wishlist changed unexpectedly.')
  response = await request(`/api/owner/products/${product._id}`, owner, { method: 'DELETE' })
  assert(response.status === 200 && !(await Product.findById(product._id)).isActive, 'Product archive action was not persisted.')
  console.log('Live action integration checks passed: conversational owner/customer commands, clarification and unsupported suggestions, role denial and customer data isolation; profile/password settings; support; product lifecycle; live search; wishlist isolation; and review eligibility.')
}

try {
  await run()
} catch (error) {
  console.error(`Customer feature integration check failed: ${error.message}`)
  process.exitCode = 1
} finally {
  if (server) await new Promise(resolve => server.close(resolve))
  if (testOrderId) await Order.deleteOne({ _id: testOrderId })
  if (testProductId) await Product.deleteOne({ _id: testProductId })
  if (testProductTwoId) await Product.deleteOne({ _id: testProductTwoId })
  if (testCategoryId) await Category.deleteOne({ _id: testCategoryId })
  if (testSupportId) await SupportRequest.deleteOne({ _id: testSupportId })
  if (createdUserIds.length) {
    await Review.deleteMany({ customer: { $in: createdUserIds } })
    await User.deleteMany({ _id: { $in: createdUserIds } })
  }
  await mongoose.disconnect()
}
