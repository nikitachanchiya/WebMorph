export const dashboardWidgets = Object.freeze({
  owner: Object.freeze([
    { key: 'revenue', label: 'Revenue statistics' },
    { key: 'orders', label: 'Order statistics' },
    { key: 'customers', label: 'Customer statistics' },
    { key: 'inventory', label: 'Inventory statistics' },
    { key: 'revenueTrend', label: 'Revenue trend' },
    { key: 'recentOrders', label: 'Recent orders' },
    { key: 'recentCustomers', label: 'Recent customer activity' },
  ]),
  customer: Object.freeze([
    { key: 'hero', label: 'Marketplace welcome' },
    { key: 'benefits', label: 'Shopping benefits' },
    { key: 'categories', label: 'Shop by category' },
    { key: 'orders', label: 'Recent orders' },
    { key: 'wishlist', label: 'Wishlist' },
    { key: 'products', label: 'Popular products' },
  ]),
})

export function defaultDashboardPreferences(role) {
  const keys = (dashboardWidgets[role] || []).map(widget => widget.key)
  return { visibleWidgets: [...keys], widgetOrder: [...keys] }
}

export function validateDashboardPreferences(value, role) {
  const allowed = (dashboardWidgets[role] || []).map(widget => widget.key)
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const { visibleWidgets, widgetOrder } = value
  if (!Array.isArray(visibleWidgets) || !Array.isArray(widgetOrder)) return null
  if (visibleWidgets.some(key => typeof key !== 'string' || !allowed.includes(key)) || new Set(visibleWidgets).size !== visibleWidgets.length) return null
  if (widgetOrder.length !== allowed.length || widgetOrder.some(key => typeof key !== 'string' || !allowed.includes(key)) || new Set(widgetOrder).size !== widgetOrder.length) return null
  return { visibleWidgets: [...visibleWidgets], widgetOrder: [...widgetOrder] }
}

const aliases = Object.freeze({
  owner: Object.freeze({
    revenue: /\b(revenue|sales|income)\b/, orders: /\b(orders?|order statistics)\b/,
    customers: /\b(customer statistics|customer stats)\b/, inventory: /\b(inventory|stock)\b/,
    revenueTrend: /\b(revenue trend|sales trend|chart|graph)\b/, recentOrders: /\b(recent orders?|latest orders?)\b/,
    recentCustomers: /\b(recent customer activity|recent customers?)\b/,
  }),
  customer: Object.freeze({
    hero: /\b(welcome|banner|hero)\b/, benefits: /\b(benefits|delivery information|shopping benefits)\b/,
    categories: /\b(categories|departments)\b/, orders: /\b(my orders|orders?|order history|tracking)\b/,
    wishlist: /\b(wishlist|wish list|saved products?)\b/, products: /\b(products?|popular picks|catalog|catalogue|shopping)\b/,
  }),
})

function keyOn(text, role) {
  const matches = Object.entries(aliases[role] || {}).map(([key, pattern]) => ({ key, match: text.match(pattern)?.[0] }))
    .filter(candidate => candidate.match)
    .sort((a, b) => b.match.length - a.match.length)
  if (!matches.length || matches.length > 1 && matches[0].match.length === matches[1].match.length) return null
  return matches[0].key
}

export function recognizeDashboardCustomization(input, role) {
  const text = String(input ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ')
  if (!text || !dashboardWidgets[role]) return null
  if (/^(restore|reset) (my )?(dashboard|layout)( to )?(the )?defaults?$/.test(text) || /^restore default dashboard$/.test(text)) {
    return { status: 'customization', operation: 'restore' }
  }
  const action = /\b(hide|remove|show|keep|display|put|move|place|arrange|focus|focused|make|set|give|prioritize)\b/.test(text)
  const ordered = action && /\b(top|first|before)\b/.test(text)
  const sectionAction = action && /\b(dashboard|layout|sections?|widgets?)\b/.test(text)
  const hideAction = /\b(hide|remove)\b/.test(text)
  const customizationCue = ordered || sectionAction || hideAction
  if (customizationCue) {
    const focusSalesRequest = /^(please )?focus my dashboard on (sales|revenue)$/.test(text)
      || /^(please )?(give me|make|set) (a )?(sales|revenue) focused (layout|dashboard)$/.test(text)
    if (role === 'owner' && focusSalesRequest) {
      return { status: 'customization', operation: 'focus-sales' }
    }
    const before = text.split(/\bbefore\b/)
    if (before.length === 2) {
      const first = keyOn(before[0], role)
      const second = keyOn(before[1], role)
      if (!first || !second || first === second) return { status: 'clarification', message: 'Name two different dashboard sections that you want to reorder.' }
      return { status: 'customization', operation: 'move-before', key: first, before: second }
    }
    const key = keyOn(text, role)
    if (/\b(hide|remove)\b/.test(text)) {
      if (!key) return { status: 'clarification', message: 'Which dashboard section would you like to hide?' }
      return { status: 'customization', operation: 'hide', key }
    }
    if (/\b(show|keep|display)\b/.test(text) && /\b(first|top)\b/.test(text)) {
      if (!key) return { status: 'clarification', message: 'Which dashboard section should appear first?' }
      return { status: 'customization', operation: 'show-first', key }
    }
    if (/\b(show|keep|display)\b/.test(text)) {
      if (!key) return { status: 'clarification', message: 'Which dashboard section would you like to show?' }
      return { status: 'customization', operation: 'show', key }
    }
    if (/\b(top|first)\b/.test(text)) {
      if (!key) return { status: 'clarification', message: 'Which dashboard section should appear first?' }
      return { status: 'customization', operation: 'show-first', key }
    }
    return { status: 'clarification', message: 'I can show, hide, or reorder dashboard sections. Tell me which section you want to change.' }
  }
  return null
}
