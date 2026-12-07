const suggestionsByIntent = Object.freeze({
  owner: Object.freeze({
    'today-sales': { label: "View today's sales", command: "View today's sales" },
    'monthly-revenue': { label: 'Check monthly revenue', command: 'Check monthly revenue' },
    'low-stock': { label: 'Find low-stock products', command: 'Find low-stock products' },
    'pending-orders': { label: 'Review pending orders', command: 'Review pending orders' },
    'recent-orders': { label: 'View recent orders', command: 'View recent orders' },
    'recent-customers': { label: 'View recent customers', command: 'View recent customers' },
  }),
  customer: Object.freeze({
    'browse-products': { label: 'Browse products', command: 'Browse products' },
    'recent-orders': { label: 'View recent orders', command: 'View recent orders' },
    'track-order': { label: 'Track an order', command: 'Track my order' },
    'my-wishlist': { label: 'Open wishlist', command: 'Open wishlist' },
  }),
})

const allowedByRole = Object.freeze({
  owner: new Set(['today-sales', 'monthly-revenue', 'low-stock', 'pending-orders', 'recent-orders', 'recent-customers']),
  customer: new Set(['browse-products', 'recent-orders', 'track-order', 'my-wishlist']),
})

const sectionSuggestions = Object.freeze({
  owner: Object.freeze({
    Dashboard: ['today-sales', 'monthly-revenue', 'low-stock', 'pending-orders', 'recent-customers'],
    Analytics: ['monthly-revenue', 'today-sales', 'recent-orders'],
    Reports: ['monthly-revenue', 'today-sales', 'recent-orders'],
    Products: ['low-stock', 'monthly-revenue', 'today-sales'],
    Inventory: ['low-stock', 'pending-orders', 'monthly-revenue'],
    Orders: ['pending-orders', 'recent-orders', 'recent-customers'],
    Customers: ['recent-customers', 'recent-orders', 'monthly-revenue'],
    Payments: ['monthly-revenue', 'today-sales', 'pending-orders'],
    Reviews: ['recent-customers', 'recent-orders'],
  }),
  customer: Object.freeze({
    Home: ['browse-products', 'recent-orders', 'track-order', 'my-wishlist'],
    'Browse products': ['browse-products', 'my-wishlist', 'recent-orders'],
    Wishlist: ['my-wishlist', 'browse-products', 'recent-orders'],
    Cart: ['browse-products', 'recent-orders', 'my-wishlist'],
    Checkout: ['browse-products', 'recent-orders'],
    'My orders': ['recent-orders', 'track-order', 'my-wishlist'],
    'Order tracking': ['track-order', 'recent-orders', 'browse-products'],
    Profile: ['recent-orders', 'my-wishlist', 'browse-products'],
  }),
})

export function getIntentSuggestions(role, section) {
  const roleSuggestions = suggestionsByIntent[role]
  if (!roleSuggestions) return []
  const preferred = sectionSuggestions[role]?.[section] || Object.keys(roleSuggestions)
  const seen = new Set()
  return preferred.filter(id => allowedByRole[role].has(id) && roleSuggestions[id] && !seen.has(id) && seen.add(id))
    .map(id => ({ id, intentId: id === 'track-order' ? 'recent-orders' : id, ...roleSuggestions[id] }))
}
