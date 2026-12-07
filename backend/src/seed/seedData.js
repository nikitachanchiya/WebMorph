export const seedPrefix = 'webmorph-demo:v1:'

export const categoryData = [
  ['electronics', 'Electronics', 'Useful audio, computing, and desk technology.'],
  ['accessories', 'Accessories', 'Everyday carry pieces for work and travel.'],
  ['home-living', 'Home & Living', 'Thoughtful accents and useful pieces for home.'],
  ['office', 'Office', 'Tools that make focused work more comfortable.'],
  ['wellness', 'Wellness', 'Simple products for rest, movement, and daily care.'],
  ['outdoor', 'Outdoor', 'Practical gear for weekends and time outside.'],
  ['kitchen', 'Kitchen', 'Durable essentials for everyday cooking and serving.'],
  ['stationery', 'Stationery', 'Paper goods for planning, notes, and ideas.'],
].map(([slug, name, description]) => ({ slug, name, description }))

const catalog = [
  ['electronics', ['Studio Headphones', 'Portable Bluetooth Speaker', 'USB-C Travel Hub', '1080p Video Webcam', 'Compact Desk Microphone', 'Wireless Keyboard', 'Adjustable Monitor Light']],
  ['accessories', ['Everyday Backpack', 'Organic Canvas Tote', 'Slim Card Holder', 'Travel Tech Pouch', 'Notebook Cover', 'Bottle Sling', 'Weekend Carryall']],
  ['home-living', ['Ceramic Pour-over Set', 'Minimal Desk Lamp', 'Cotton Woven Throw', 'Seagrass Storage Basket', 'Stoneware Mug Pair', 'Glass Water Carafe', 'Soy Candle Trio']],
  ['office', ['Oak Monitor Riser', 'Felt Desk Organizer', 'Weekly Task Planner', 'Brass Pen Set', 'Magnetic Cable Clips', 'Ergonomic Foot Rest']],
  ['wellness', ['Cork Yoga Mat', 'Textured Foam Roller', 'Linen Sleep Mask', 'Quiet Room Diffuser', 'Insulated Water Bottle', 'Stretch Band Set']],
  ['outdoor', ['Trail Daypack', 'Compact Picnic Blanket', 'Stainless Camp Cup', 'Rechargeable Trail Lantern', 'Packable Rain Shell', 'Everyday Field Cap']],
  ['kitchen', ['Acacia Serving Board', 'Digital Kitchen Scale', 'Linen Apron', 'Glass Meal Prep Set', 'Manual Coffee Grinder', 'Cotton Kitchen Towels']],
  ['stationery', ['Dot Grid Journal', 'Recycled Note Cards', 'Pocket Sketchbook', 'Color Study Pencil Set', 'Daily Desk Notepad']],
]

const priceRangesByCategory = {
  electronics: [799, 7999], accessories: [399, 4999], 'home-living': [499, 6499],
  office: [299, 7999], wellness: [299, 2999], outdoor: [399, 5999],
  kitchen: [249, 4499], stationery: [99, 999],
}
const productPriceByName = {
  'Studio Headphones': 3499, 'Portable Bluetooth Speaker': 2499, 'USB-C Travel Hub': 1899,
  '1080p Video Webcam': 2299, 'Compact Desk Microphone': 2999, 'Wireless Keyboard': 1799,
  'Adjustable Monitor Light': 1999, 'Everyday Backpack': 2499, 'Organic Canvas Tote': 699,
  'Slim Card Holder': 899, 'Travel Tech Pouch': 1199, 'Notebook Cover': 999,
  'Bottle Sling': 799, 'Weekend Carryall': 2799, 'Ceramic Pour-over Set': 1499,
  'Minimal Desk Lamp': 2499, 'Cotton Woven Throw': 2999, 'Seagrass Storage Basket': 1299,
  'Stoneware Mug Pair': 899, 'Glass Water Carafe': 1199, 'Soy Candle Trio': 1499,
  'Oak Monitor Riser': 3499, 'Felt Desk Organizer': 1299, 'Weekly Task Planner': 499,
  'Brass Pen Set': 1499, 'Magnetic Cable Clips': 299, 'Ergonomic Foot Rest': 2499,
  'Cork Yoga Mat': 1799, 'Textured Foam Roller': 899, 'Linen Sleep Mask': 599,
  'Quiet Room Diffuser': 1999, 'Insulated Water Bottle': 999, 'Stretch Band Set': 699,
  'Trail Daypack': 2999, 'Compact Picnic Blanket': 1499, 'Stainless Camp Cup': 599,
  'Rechargeable Trail Lantern': 1799, 'Packable Rain Shell': 4999, 'Everyday Field Cap': 799,
  'Acacia Serving Board': 1299, 'Digital Kitchen Scale': 999, 'Linen Apron': 1199,
  'Glass Meal Prep Set': 1799, 'Manual Coffee Grinder': 2499, 'Cotton Kitchen Towels': 499,
  'Dot Grid Journal': 299, 'Recycled Note Cards': 199, 'Pocket Sketchbook': 249,
  'Color Study Pencil Set': 399, 'Daily Desk Notepad': 149,
}
const imageIdsByCategory = {
  electronics: ['1505740420928-5e560c06d30e', '1589003077984-894e133dabab', '1498050108023-c5249f4df085', '1517336714731-489689fd1ca8', '1587829741301-dc798b83add3', '1505751171710-1f6d0ace5a85', '1599955051125-571f47e04316'],
  accessories: ['1553062407-98eeb64c6a62', '1526481280695-3c687fd5432c', '1590874103328-eac38a683ce7', '1551232864-3b4b0ad7d2d5', '1548036328-c9fa89d128fa', '1491553895911-0055eca6402d', '1591561954557-26941169b49e'],
  'home-living': ['1490312278390-ab64016e0aa9', '1505693416388-ac5ce068fe85', '1513519245088-0e12902e5a38', '1493809842364-78817add7ffb', '1494438639946-1ebd1d20bf85', '1507473885765-e6ed057f782c', '1519710164239-da123dc03ef4'],
  office: ['1497366216548-37526070297c', '1497366811353-6870744d04b2', '1497366754035-f200968a6e72', '1524758631624-e2822e304c36', '1521737711867-e3b97375f902', '1522071820081-009f0129c71c'],
  wellness: ['1544367567-0f2fcb009e0b', '1575052814086-f385e2e2ad1b', '1545205597-3d9d02c29597', '1599447421416-3414500d18a5', '1518611012118-696072aa579a', '1526506118085-60ce8714f8c5'],
  outdoor: ['1472396961693-142e6e269027', '1500530855697-b586d89ba3ee', '1470770841072-f978cf4d019e', '1476480862126-209bfaa8edc8', '1464822759023-fed622ff2c3b', '1551632811-561732d1e306'],
  kitchen: ['1556911220-e15b29be8c8f', '1601050690597-df0568f70950', '1556909114-f6e7ad7d3136', '1556912172-45b7abe8b7e1', '1556911261-6b901a8cfc0a', '1495521821757-a1efb6729352'],
  stationery: ['1455390582262-044cdead277a', '1456324504439-367cee3b3c32', '1517842645767-c639042777db', '1453738773917-9c3eff1db985', '1506784983877-45594efa4cbe'],
}
const categories = new Map(categoryData.map(category => [category.slug, category]))

export const productData = catalog.flatMap(([categorySlug, names], categoryIndex) => names.map((name, itemIndex) => {
  const skuPrefix = categorySlug.split('-').map(part => part[0]).join('').toUpperCase().padEnd(3, 'X')
  const sku = `${skuPrefix}-${String(categoryIndex * 10 + itemIndex + 1).padStart(4, '0')}`
    const [minimumPrice, maximumPrice] = priceRangesByCategory[categorySlug]
    const price = productPriceByName[name] ?? Number((minimumPrice + ((itemIndex * 7 + categoryIndex * 11) % 9) * (maximumPrice - minimumPrice) / 8).toFixed(2))
  const stock = [0, 4, 8, 17, 36, 84, 146, 230][(categoryIndex + itemIndex * 3) % 8]
  const category = categories.get(categorySlug)
  return {
    seedKey: `${seedPrefix}product:${sku}`,
    name,
    sku,
    description: `${name} is a carefully selected ${category.name.toLowerCase()} essential, designed for dependable everyday use with considered materials and a clean, practical finish.`,
    imageUrl: `https://images.unsplash.com/photo-${imageIdsByCategory[categorySlug][itemIndex]}?auto=format&fit=crop&w=900&q=80`,
    categorySlug,
    price,
    stock,
    lowStockThreshold: 10,
    isActive: true,
  }
}))

export function customerData() {
  return Array.from({ length: 30 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0')
    return {
      seedKey: `${seedPrefix}customer:${number}`,
      name: `Demo Customer ${number}`,
      email: `customer${number}@webmorph.example.test`,
      role: 'customer',
      isActive: true,
    }
  })
}

export function orderData({ ownerId, customers, products, now = new Date(), currency = 'INR' }) {
  const demoCustomers = customers.filter(customer => customer?.email?.endsWith('@webmorph.example.test'))
  if (!demoCustomers.length) throw new Error('Demo order seeding requires at least one reserved @webmorph.example.test customer.')
  if (products.length < 2) throw new Error('Demo order seeding requires at least two stored products.')
  const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
  return Array.from({ length: 100 }, (_, index) => {
    const number = index + 1
    const ageDays = number <= 30 ? number - 1 : Math.round(30 + ((number - 30) * 330 / 70))
    const placedAt = new Date(now.getTime() - ageDays * 86400000 - (index % 12) * 3600000)
    const customer = demoCustomers[(index * 7) % demoCustomers.length]
    const selected = [products[(index * 3) % products.length], products[(index * 3 + 13) % products.length]]
    const items = selected.map((product, itemIndex) => {
      const quantity = 1 + ((index + itemIndex) % 3)
      return { product: product._id, productName: product.name, sku: product.sku, quantity, unitPrice: product.price, lineTotal: Number((product.price * quantity).toFixed(2)) }
    })
    const subtotal = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2))
    const tax = Number((subtotal * 0.08).toFixed(2))
    const shipping = subtotal >= 8000 ? 0 : 199
    const status = statuses[index % statuses.length]
    return {
      seedKey: `${seedPrefix}order:${String(number).padStart(4, '0')}`,
      orderNumber: `WM-DEMO-${String(number).padStart(4, '0')}`,
      owner: ownerId,
      customer: customer._id,
      items,
      subtotal,
      tax,
      shipping,
      totalAmount: Number((subtotal + tax + shipping).toFixed(2)),
      currency,
      status,
      placedAt,
    }
  })
}

export function paymentData(order) {
  const index = Number(order.orderNumber.slice(-4)) - 1
  const status = order.status === 'cancelled'
    ? 'refunded'
    : order.status === 'pending'
      ? (index % 2 === 0 ? 'pending' : 'failed')
      : 'succeeded'
  return {
    seedKey: `${seedPrefix}payment:${order.orderNumber}`,
    order: order._id,
    customer: order.customer,
    amount: order.totalAmount,
    currency: order.currency,
    method: ['card', 'bank_transfer', 'wallet'][index % 3],
    status,
    transactionId: `DEMO-TXN-${String(index + 1).padStart(6, '0')}`,
    paidAt: status === 'succeeded' || status === 'refunded' ? order.placedAt : null,
  }
}

export function reviewData({ customers, products }) {
  const titles = ['A useful everyday upgrade', 'Thoughtful details', 'Works exactly as expected', 'A lovely addition', 'Good quality for daily use']
  return Array.from({ length: 40 }, (_, index) => {
    const product = products[(index * 7) % products.length]
    const customer = customers[(index * 11) % customers.length]
    const rating = [5, 4, 5, 3, 4, 5, 4][index % 7]
    return {
      seedKey: `${seedPrefix}review:${String(index + 1).padStart(3, '0')}`,
      product: product._id,
      customer: customer._id,
      rating,
      title: titles[index % titles.length],
      comment: `The ${product.name.toLowerCase()} has been a dependable part of my routine. The finish feels considered and it is easy to use.`,
      isPublished: true,
    }
  })
}
