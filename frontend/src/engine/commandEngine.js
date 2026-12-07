import { recognizeCommand } from '../../../shared/commandRecognition.mjs'

export const commandIntents = [
  { id: 'today-sales', label: "Today's sales", explanation: 'Today’s sales summary is in focus, with revenue and recent orders moved to the top.', navigation: 'Dashboard', sections: ['sales', 'orders'] },
  { id: 'low-stock', label: 'Low-stock products', explanation: 'Inventory needing attention is prioritized and unrelated sales panels are hidden.', navigation: 'Inventory', sections: ['inventory', 'products'] },
  { id: 'pending-orders', label: 'Pending orders', explanation: 'Pending orders are brought forward for quick review.', navigation: 'Orders', sections: ['orders'] },
  { id: 'monthly-revenue', label: 'Monthly revenue analysis', explanation: 'Revenue analytics and product performance are emphasized for analysis.', navigation: 'Analytics', sections: ['sales', 'products'] },
  { id: 'recent-customers', label: 'Recent customers', explanation: 'Customer activity is placed first so recent relationships are easy to review.', navigation: 'Customers', sections: ['customers', 'orders'] },
  { id: 'recent-orders', label: 'Recent orders', explanation: 'Your recent orders and tracking summary are prioritized.', navigation: 'My orders', sections: ['orders', 'tracking'] },
  { id: 'my-wishlist', label: 'My wishlist', explanation: 'Your saved products are brought into focus.', navigation: 'Wishlist', sections: ['wishlist'] },
  { id: 'browse-products', label: 'Browse products', explanation: 'Available products are brought into focus.', navigation: 'Browse products', sections: ['products'] },
]

export function detectCommand(input, role = 'owner') {
  const result = recognizeCommand(input, role)
  if (result.status !== 'matched') return null
  const intent = commandIntents.find(candidate => candidate.id === result.id)
  if (!intent) return null
  if (role === 'owner' && intent.id === 'recent-orders') return { ...intent, navigation: 'Orders', sections: ['orders'] }
  return intent
}
