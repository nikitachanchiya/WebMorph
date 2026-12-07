import test from 'node:test'
import assert from 'node:assert/strict'
import { customerData, orderData, productData } from '../src/seed/seedData.js'
import { productImageUrl } from '../src/utils/productImage.js'
import { customerOrderScope } from '../src/utils/customerOrderScope.js'
import { realisticPriceForProduct } from '../src/utils/realisticProductPrice.js'
import { calculateOrderTotals } from '../src/utils/orderPricing.js'
import { checkoutTotals } from '../../frontend/src/utils/checkoutTotals.js'

test('customer order scope uses only the authenticated MongoDB user id', () => {
  const authenticatedId = 'customer-object-id'
  const filter = customerOrderScope({ _id: authenticatedId, customerId: 'attacker-supplied-id' })
  assert.deepEqual(filter, { customer: authenticatedId })
  assert.equal('customerId' in filter, false)
})

test('demo orders are generated only for reserved demo customers', () => {
  const customers = customerData().map((customer, index) => ({ ...customer, _id: `demo-${index}` }))
  const products = productData.slice(0, 14).map((product, index) => ({ ...product, _id: `product-${index}` }))
  const orders = orderData({ ownerId: 'owner-id', customers, products })
  const demoIds = new Set(customers.map(customer => customer._id))
  assert.equal(orders.length, 100)
  assert.ok(orders.every(order => demoIds.has(order.customer)))
})

test('seed catalog assigns a distinct image URL to every seeded product', () => {
  const urls = productData.map(product => product.imageUrl)
  assert.equal(urls.length, 50)
  assert.equal(new Set(urls).size, urls.length)
  assert.ok(urls.every(url => url.startsWith('https://')))
})

test('seeded demo prices are varied INR retail prices within their category ranges', () => {
  const ranges = {
    electronics: [499, 8000], accessories: [99, 5000], 'home-living': [199, 6500],
    office: [99, 8000], wellness: [99, 3000], outdoor: [99, 6000],
    kitchen: [99, 4500], stationery: [49, 1000],
  }
  const prices = productData.map(product => product.price)
  assert.ok(new Set(prices).size >= 20, 'the catalog should use varied prices rather than a fixed price per category')
  for (const product of productData) {
    const [minimum, maximum] = ranges[product.categorySlug]
    assert.ok(product.price >= minimum && product.price <= maximum, `${product.name}: ₹${product.price}`)
  }
  assert.equal(productData.find(product => product.name === 'Portable Bluetooth Speaker').price, 2499)
  assert.equal(productData.find(product => product.name === 'Studio Headphones').price, 3499)
})

test('seeded fallback images remain unique for existing products without stored URLs', () => {
  const urls = productData.map(product => productImageUrl({ name: product.name, sku: product.sku }))
  assert.equal(new Set(urls).size, urls.length)
})

test('existing underpriced electronics are repaired by product type with varied INR targets', () => {
  const examples = [
    { name: 'Music Speaker', category: { name: 'Electronics' }, price: 41 },
    { name: 'Wireless Keyboard', category: { name: 'Electronics' }, price: 99 },
    { name: 'Gaming Mouse', category: { name: 'Electronics' }, price: 49 },
    { name: 'Smart Watch', category: { name: 'Accessories' }, price: 250 },
    { name: '24 inch Monitor', category: { name: 'Electronics' }, price: 999 },
  ]
  const prices = examples.map((product, index) => realisticPriceForProduct({ ...product, sku: `TEST-${index}` }))
  assert.ok(prices[0] >= 799 && prices[0] <= 8000)
  assert.ok(prices[1] >= 399 && prices[1] <= 4000)
  assert.ok(prices[2] >= 199 && prices[2] <= 2000)
  assert.ok(prices[3] >= 1000 && prices[3] <= 10000)
  assert.ok(prices[4] >= 5000 && prices[4] <= 25000)
  assert.equal(new Set(prices).size, prices.length)
})

test('frontend and backend checkout totals agree using the current product price', () => {
  const speakerPrice = 2499
  const subtotal = speakerPrice * 2
  const expected = { subtotal: 4998, tax: 399.84, shipping: 199, totalAmount: 5596.84 }
  assert.deepEqual(calculateOrderTotals(subtotal), expected)
  assert.deepEqual(checkoutTotals(subtotal), expected)
  assert.deepEqual(calculateOrderTotals(8000), { subtotal: 8000, tax: 640, shipping: 0, totalAmount: 8640 })
})
