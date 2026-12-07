import test from 'node:test'
import assert from 'node:assert/strict'
import { applyDashboardChange, readDashboardPreferences } from '../src/commands/dashboardPreferences.js'
import { recognizeDashboardCustomization, defaultDashboardPreferences, validateDashboardPreferences } from '../../shared/dashboardPreferences.mjs'
import { RuleBasedCommandInterpreter } from '../src/commands/interpreter.js'

test('recognizes role-scoped natural language dashboard customizations', () => {
  const cases = [
    ['Focus my dashboard on sales.', 'owner', 'focus-sales'],
    ['Put revenue at the top.', 'owner', 'show-first'],
    ['Hide customer statistics.', 'owner', 'hide'],
    ['Show inventory before orders.', 'owner', 'move-before'],
    ['Give me a sales-focused layout.', 'owner', 'focus-sales'],
    ['Show my orders first.', 'customer', 'show-first'],
    ['Put my wishlist at the top.', 'customer', 'show-first'],
    ['Show products before order history.', 'customer', 'move-before'],
  ]
  for (const [phrase, role, operation] of cases) assert.equal(recognizeDashboardCustomization(phrase, role)?.operation, operation, phrase)
  assert.equal(recognizeDashboardCustomization("Hide sections I don't use.", 'customer').status, 'clarification')
  assert.equal(recognizeDashboardCustomization('Show my recent orders.', 'customer'), null)
  assert.equal(recognizeDashboardCustomization('Track the first one.', 'customer'), null)
  assert.equal(recognizeDashboardCustomization('Show its details.', 'customer'), null)
  assert.equal(recognizeDashboardCustomization('What should I focus on for sales?', 'owner'), null)
  assert.equal(recognizeDashboardCustomization('Put my wishlist at the top.', 'owner').status, 'clarification')
})

test('existing interpreter contract handles customization intents without hijacking normal commands', async () => {
  const interpreter = new RuleBasedCommandInterpreter()
  assert.equal((await interpreter.interpret({ command: 'Put revenue at the top', role: 'owner' })).operation, 'show-first')
  assert.deepEqual(await interpreter.interpret({ command: 'Show my recent orders', role: 'customer' }), { status: 'matched', id: 'recent-orders' })
  assert.equal((await interpreter.interpret({ command: 'Hide sections I do not use', role: 'customer' })).status, 'clarification')
})

test('preferences validate keys and order against each role allowlist', () => {
  const owner = defaultDashboardPreferences('owner')
  const customer = defaultDashboardPreferences('customer')
  assert.equal(validateDashboardPreferences(owner, 'owner') !== null, true)
  assert.equal(validateDashboardPreferences(owner, 'customer'), null)
  assert.equal(validateDashboardPreferences({ ...owner, visibleWidgets: [...owner.visibleWidgets, 'ArbitraryComponent'] }, 'owner'), null)
  assert.equal(validateDashboardPreferences({ ...customer, widgetOrder: [...customer.widgetOrder].reverse().slice(1) }, 'customer'), null)
})

test('preference changes show, hide, reorder and restore only allowlisted widgets', () => {
  const ownerDefaults = defaultDashboardPreferences('owner')
  const focused = applyDashboardChange(ownerDefaults, recognizeDashboardCustomization('Give me a sales focused layout', 'owner'), 'owner')
  assert.deepEqual(focused.visibleWidgets, ['revenue', 'revenueTrend', 'orders'])
  assert.deepEqual(applyDashboardChange(focused, recognizeDashboardCustomization('Restore Default Dashboard', 'owner'), 'owner'), ownerDefaults)
  const hidden = applyDashboardChange(ownerDefaults, { operation: 'hide', key: 'customers' }, 'owner')
  assert.equal(hidden.visibleWidgets.includes('customers'), false)
  assert.equal(applyDashboardChange(ownerDefaults, { operation: 'hide', key: 'wishlist' }, 'owner'), null)
  const moved = applyDashboardChange(defaultDashboardPreferences('customer'), recognizeDashboardCustomization('Show products before order history', 'customer'), 'customer')
  assert.ok(moved.widgetOrder.indexOf('products') < moved.widgetOrder.indexOf('orders'))
})

test('missing or invalid saved preferences safely fall back to role defaults', () => {
  assert.deepEqual(readDashboardPreferences(null, 'customer'), defaultDashboardPreferences('customer'))
  assert.deepEqual(readDashboardPreferences({ dashboardPreferences: { visibleWidgets: ['ownerSecret'], widgetOrder: ['ownerSecret'] } }, 'customer'), defaultDashboardPreferences('customer'))
})
