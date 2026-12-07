const commandViews = Object.freeze({
  owner: Object.freeze({
    'today-sales': { target: 'Dashboard', widgets: ['sales', 'orders'] },
    'low-stock': { target: 'Inventory', widgets: ['products'] },
    'pending-orders': { target: 'Orders', widgets: ['orders'] },
    'recent-orders': { target: 'Orders', widgets: ['orders'] },
    'monthly-revenue': { target: 'Analytics', widgets: ['sales', 'orders'] },
    'recent-customers': { target: 'Customers', widgets: ['customers'] },
  }),
  customer: Object.freeze({
    'recent-orders': { target: 'My orders', widgets: ['orders', 'tracking'] },
    'my-wishlist': { target: 'Wishlist', widgets: ['wishlist'] },
    'browse-products': { target: 'Browse products', widgets: ['products'] },
  }),
})

/** Accept only known navigation targets and widget keys; never execute response strings. */
export function normalizeCommandResponse(response, role) {
  const id = response?.intent?.id
  const roleViews = commandViews[role]
  const known = roleViews && Object.hasOwn(roleViews, id) ? roleViews[id] : null
  if (!known || response?.navigation?.target !== known.target || !response?.data || typeof response.data !== 'object' || Array.isArray(response.data)) return null

  const requestedWidgets = Array.isArray(response.ui?.focus) ? response.ui.focus : []
  const focus = [...new Set(requestedWidgets.filter(widget => known.widgets.includes(widget)))].slice(0, known.widgets.length)
  if (!focus.length) return null

  return {
    intent: {
      id,
      label: typeof response.intent.label === 'string' ? response.intent.label.slice(0, 80) : id,
      description: typeof response.intent.description === 'string' ? response.intent.description.slice(0, 240) : '',
      explanation: typeof response.intent.description === 'string' ? response.intent.description.slice(0, 240) : '',
    },
    navigation: { target: known.target },
    ui: { focus, filters: {} },
    data: response.data,
    fallback: response.fallback === true,
  }
}
