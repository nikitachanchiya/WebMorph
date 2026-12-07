import { recognizeCommand } from '../../../shared/commandRecognition.mjs'

export const commandIntents = Object.freeze({
  owner: Object.freeze([
    { id: 'today-sales', label: "Today's sales", description: 'Review sales recorded today.', navigation: { target: 'Dashboard', sections: ['sales', 'orders'] }, ui: { focus: ['sales', 'orders'], filters: { period: 'today' } } },
    { id: 'low-stock', label: 'Low-stock products', description: 'Review active products at or below their stock threshold.', navigation: { target: 'Inventory', sections: ['inventory', 'products'] }, ui: { focus: ['products'], filters: { stock: 'low' } } },
    { id: 'pending-orders', label: 'Pending orders', description: 'Review orders awaiting processing.', navigation: { target: 'Orders', sections: ['orders'] }, ui: { focus: ['orders'], filters: { status: 'pending' } } },
    { id: 'recent-orders', label: 'Recent orders', description: 'Review the latest orders placed in your store.', navigation: { target: 'Orders', sections: ['orders'] }, ui: { focus: ['orders'], filters: { sort: 'recent' } } },
    { id: 'monthly-revenue', label: 'Monthly revenue analysis', description: 'Review this month’s successful INR payments.', navigation: { target: 'Analytics', sections: ['sales', 'orders'] }, ui: { focus: ['sales', 'orders'], filters: { period: 'month' } } },
    { id: 'recent-customers', label: 'Recent customers', description: 'Review customers with recent orders in your store.', navigation: { target: 'Customers', sections: ['customers', 'orders'] }, ui: { focus: ['customers'], filters: { sort: 'recent-activity' } } },
  ]),
  customer: Object.freeze([
    { id: 'recent-orders', label: 'My recent orders', description: 'Review orders placed by your account.', navigation: { target: 'My orders', sections: ['orders', 'tracking'] }, ui: { focus: ['orders', 'tracking'], filters: { sort: 'recent' } } },
    { id: 'my-wishlist', label: 'My wishlist', description: 'Review products saved to your account.', navigation: { target: 'Wishlist', sections: ['wishlist'] }, ui: { focus: ['wishlist'], filters: {} } },
    { id: 'browse-products', label: 'Browse products', description: 'Explore products currently available in the catalogue.', navigation: { target: 'Browse products', sections: ['products'] }, ui: { focus: ['products'], filters: {} } },
  ]),
})

export function matchRuleBasedIntent(command, role) {
  const result = recognizeCommand(command, role)
  if (result.status !== 'matched') return null
  return commandIntents[role]?.find(intent => intent.id === result.id) || null
}

export function analyzeRuleBasedCommand(command, role) {
  const result = recognizeCommand(command, role)
  if (result.status === 'matched') {
    const intent = commandIntents[role]?.find(candidate => candidate.id === result.id)
    return intent ? { status: 'matched', id: intent.id } : { status: 'unsupported', candidateIds: [] }
  }
  return result
}
