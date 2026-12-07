const DEFAULT_TTL_MS = 30 * 60 * 1000
const MAX_CONTEXTS = 5000
const contexts = new Map()

function trimContexts(now) {
  for (const [key, value] of contexts) if (value.expiresAt <= now) contexts.delete(key)
  while (contexts.size > MAX_CONTEXTS) contexts.delete(contexts.keys().next().value)
}

export function getCommandContext(userId, role, now = Date.now()) {
  if (!userId) return null
  trimContexts(now)
  const value = contexts.get(String(userId))
  if (!value || value.role !== role || value.expiresAt <= now) {
    contexts.delete(String(userId))
    return null
  }
  return { intentId: value.intentId, role: value.role, page: value.page, entities: { ...value.entities } }
}

export function setCommandContext(userId, role, intentId, entities = {}, page = 0, now = Date.now()) {
  if (!userId || !['owner', 'customer'].includes(role) || !intentId) return
  trimContexts(now)
  const safeIds = list => [...new Set((Array.isArray(list) ? list : []).map(String).filter(id => /^[a-f\d]{24}$/i.test(id)))].slice(0, 100)
  contexts.delete(String(userId))
  contexts.set(String(userId), {
    role,
    intentId,
    page: Number.isInteger(page) && page >= 0 ? Math.min(page, 1000) : 0,
    entities: {
      orders: safeIds(entities.orders),
      products: safeIds(entities.products),
      customers: safeIds(entities.customers),
    },
    expiresAt: now + DEFAULT_TTL_MS,
  })
}

export function clearCommandContext(userId) {
  if (userId) contexts.delete(String(userId))
}

export function resetCommandContextsForTests() { contexts.clear() }
