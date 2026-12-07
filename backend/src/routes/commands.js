import { Router } from 'express'
import { commandInterpreter } from '../commands/interpreter.js'
import { commandIntents } from '../commands/intents.js'
import { resolveIntentData } from '../commands/resolveIntentData.js'
import { requireAuth } from '../middleware/auth.js'
import { clearCommandContext, getCommandContext, setCommandContext } from '../commands/contextStore.js'
import { recognizeFollowup } from '../../../shared/commandRecognition.mjs'
import User from '../models/User.js'
import { applyDashboardChange, readDashboardPreferences } from '../commands/dashboardPreferences.js'
import { defaultDashboardPreferences, validateDashboardPreferences } from '../../../shared/dashboardPreferences.mjs'

const router = Router()
router.use(requireAuth)
router.use((_req, res, next) => {
  res.set('Cache-Control', 'private, no-store, max-age=0')
  res.set('Vary', 'Cookie')
  next()
})
router.get('/preferences', (req, res) => {
  return res.json({ role: req.user.role, preferences: readDashboardPreferences(req.user, req.user.role) })
})
router.put('/preferences', async (req, res, next) => {
  const role = req.user.role
  const preferences = req.body?.restoreDefaults === true
    ? defaultDashboardPreferences(role)
    : validateDashboardPreferences(req.body, role)
  if (!preferences) return res.status(400).json({ error: 'Dashboard preferences contain an invalid widget or order.' })
  try {
    await User.updateOne({ _id: req.user._id, role }, { $set: { dashboardPreferences: preferences } })
    return res.json({ role, preferences })
  } catch (error) { return next(error) }
})
router.post('/reset', (req, res) => {
  clearCommandContext(String(req.user._id))
  return res.status(204).end()
})

const entityKeyByIntent = Object.freeze({
  'low-stock': 'products', 'pending-orders': 'orders', 'recent-orders': 'orders',
  'recent-customers': 'customers', 'my-wishlist': 'products', 'browse-products': 'products',
  'today-sales': 'orders', 'monthly-revenue': 'orders',
})

function entityIdsFor(intentId, data) {
  const key = entityKeyByIntent[intentId]
  if (!key) return []
  const rows = key === 'products' ? (data.products || data.wishlist || [])
    : key === 'orders' ? (data.orders || data.recentOrders || []) : (data.customers || [])
  return rows.map(row => row?._id).filter(Boolean).map(String)
}

function clarify(res, message = 'Which item do you mean? Please name its position, such as the first or second one.') {
  return res.status(422).json({ error: 'I need a little more context to do that safely.', clarification: { message, options: [] } })
}

function followupEntityKey(intentId) {
  if (intentId === 'recent-orders' || intentId === 'pending-orders' || intentId === 'today-sales' || intentId === 'monthly-revenue') return 'orders'
  if (intentId === 'recent-customers') return 'customers'
  if (['low-stock', 'browse-products', 'my-wishlist'].includes(intentId)) return 'products'
  return null
}

const exampleByIntent = Object.freeze({
  'today-sales': 'How much money did I make today?',
  'monthly-revenue': 'What is my revenue this month?',
  'low-stock': 'Which items are running out?',
  'pending-orders': 'What orders are waiting for processing?',
  'recent-orders': 'Show me my latest purchases',
  'recent-customers': 'Who recently purchased something?',
  'my-wishlist': 'What products have I saved?',
  'browse-products': "I want to see what's available",
})

function suggestionsFor(role) {
  return (commandIntents[role] || []).map(intent => ({ label: intent.label, command: exampleByIntent[intent.id] || intent.label }))
}

router.post('/', async (req, res, next) => {
  const command = typeof req.body?.command === 'string' ? req.body.command.trim() : ''
  if (!command || command.length > 300) return res.status(400).json({ error: 'Enter a command between 1 and 300 characters.' })

  try {
    const role = req.user.role
    const userId = String(req.user._id)
    const followup = recognizeFollowup(command)
    if (followup?.kind === 'back') {
      clearCommandContext(userId)
      return res.json({ reset: true })
    }

    const previous = followup ? getCommandContext(userId, role) : null
    if (!followup) clearCommandContext(userId)
    if (followup && !previous) return clarify(res, 'There is no recent command to follow up on. Start with a supported request first.')

    let followupIntentId = null
    let followupOptions = { page: 0, entityIds: null }
    if (followup) {
      followupIntentId = previous.intentId
      const key = followupEntityKey(followupIntentId)
      if (!key) return clarify(res, 'That result does not contain a list to continue. Please start with a supported list command.')
      const ids = previous.entities[key] || []
      if (followup.kind === 'more') {
        if (!['low-stock', 'pending-orders', 'recent-orders', 'recent-customers', 'browse-products'].includes(followupIntentId)) {
          return clarify(res, 'There is no additional list for that result. Please start with a supported list command.')
        }
        followupOptions.page = previous.page + 1
      } else if (followup.kind === 'lowest-stock') {
        if (role !== 'owner' || followupIntentId !== 'low-stock') return clarify(res, 'Ask for low-stock products first, then ask which has the lowest stock.')
        if (!ids.length) return clarify(res, 'There are no low-stock products in the previous results.')
        followupOptions.entityIds = ids
        followupOptions.lowestStock = true
      } else if (followup.kind === 'prices') {
        if (!['low-stock', 'browse-products', 'my-wishlist'].includes(followupIntentId)) return clarify(res, 'Ask about a product list first so I know which prices you mean.')
        if (!followup.plural) {
          if (followup.index != null) followupOptions.entityIds = ids[followup.index] ? [ids[followup.index]] : []
          else if (ids.length === 1) followupOptions.entityIds = ids
          else return clarify(res)
        } else followupOptions.entityIds = ids
        if (!followupOptions.entityIds?.length) return clarify(res, 'I could not identify a product in the previous results. Please show the products again.')
      } else if (followup.kind === 'track' || followup.kind === 'details') {
        if (followup.kind === 'track' && (role !== 'customer' || followupIntentId !== 'recent-orders')) return clarify(res, 'Ask for your recent orders first. I can track only your own orders.')
        if (followup.kind === 'details' && !['recent-orders', 'pending-orders', 'today-sales', 'monthly-revenue', 'recent-customers', 'low-stock', 'browse-products', 'my-wishlist'].includes(followupIntentId)) return clarify(res)
        const itemIds = followup.kind === 'details' && key === 'customers' ? previous.entities.customers || [] : ids
        if (followup.index != null) followupOptions.entityIds = itemIds[followup.index] ? [itemIds[followup.index]] : []
        else if (itemIds.length === 1) followupOptions.entityIds = itemIds
        else return clarify(res)
        if (!followupOptions.entityIds.length) return clarify(res, 'That item is not in the previous results. Please show the list again.')
      } else return clarify(res)
    }

    // Role is trusted only from requireAuth's database-backed JWT user.
    const interpreted = followup
      ? { status: 'matched', id: followupIntentId }
      : await commandInterpreter.interpret({ command, role })
    if (interpreted?.status === 'clarification') {
      return res.status(422).json({ error: 'That dashboard change needs one more detail.', clarification: { message: interpreted.message, options: [] } })
    }
    if (interpreted?.status === 'customization') {
      const current = readDashboardPreferences(req.user, role)
      const preferences = applyDashboardChange(current, interpreted, role)
      if (!preferences) return res.status(422).json({ error: 'That dashboard section is not available for this account.' })
      await User.updateOne({ _id: req.user._id, role }, { $set: { dashboardPreferences: preferences } })
      const message = interpreted.operation === 'restore' ? 'Your dashboard defaults have been restored.' : 'Your dashboard preferences have been saved.'
      return res.json({ preferenceUpdate: { role, preferences, message } })
    }
    const allowedIntents = commandIntents[role] || []
    if (interpreted?.status === 'ambiguous') {
      const options = [...new Set(interpreted.candidateIds || [])]
        .map(id => allowedIntents.find(candidate => candidate.id === id))
        .filter(Boolean)
        .map(intent => ({ label: intent.label, command: exampleByIntent[intent.id] || intent.label }))
      if (options.length > 1) return res.status(422).json({
        error: 'That request could mean more than one thing.',
          clarification: { message: 'Which of these would you like to see?', options },
      })
    }
    const intentId = interpreted?.status === 'matched' ? interpreted.id : interpreted?.id || interpreted?.intent?.id
    const intent = allowedIntents.find(allowed => allowed.id === intentId)
    if (!intent) {
      return res.status(422).json({
        error: 'That command is not supported yet. Try one of these requests:',
        suggestions: suggestionsFor(role),
      })
    }

    // The interpreter can select only an allowlisted intent ID. Queries are
    // hard-coded here and receive the authenticated user, never a model query.
    const data = await resolveIntentData(intent.id, req.user, new Date(), followupOptions)
    if (data === null) return res.status(403).json({ error: 'That command is not available for this account.' })

    const newIds = entityIdsFor(intent.id, data)
    const priorIds = followup ? (previous.entities[entityKeyByIntent[intent.id]] || []) : []
    const mergedIds = followup && followup.kind === 'more' ? [...new Set([...priorIds, ...newIds])] : newIds
    setCommandContext(userId, role, intent.id, { [entityKeyByIntent[intent.id]]: mergedIds }, followup ? followupOptions.page : 0)

    return res.json({
      intent: { id: intent.id, label: intent.label, description: intent.description, explanation: intent.description },
      navigation: intent.navigation,
      ui: intent.ui,
      data,
    })
  } catch (error) { return next(error) }
})

export default router
