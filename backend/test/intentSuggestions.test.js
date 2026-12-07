import test from 'node:test'
import assert from 'node:assert/strict'
import { getIntentSuggestions } from '../../frontend/src/engine/intentSuggestions.js'
import { analyzeRuleBasedCommand } from '../src/commands/intents.js'

test('suggestions are authenticated-role-specific and adapt to dashboard sections', () => {
  const ownerSuggestions = getIntentSuggestions('owner', 'Dashboard')
  const customerSuggestions = getIntentSuggestions('customer', 'Home')
  assert.deepEqual(ownerSuggestions.map(item => item.label), [
    "View today's sales", 'Check monthly revenue', 'Find low-stock products', 'Review pending orders', 'View recent customers',
  ])
  assert.deepEqual(customerSuggestions.map(item => item.label), [
    'Browse products', 'View recent orders', 'Track an order', 'Open wishlist',
  ])
  assert.equal(ownerSuggestions.some(item => ['browse-products', 'my-wishlist', 'track-order'].includes(item.id)), false)
  assert.equal(customerSuggestions.some(item => ['today-sales', 'monthly-revenue', 'low-stock', 'pending-orders', 'recent-customers'].includes(item.id)), false)
  assert.deepEqual(getIntentSuggestions('owner', 'Orders').map(item => item.id), ['pending-orders', 'recent-orders', 'recent-customers'])
  assert.deepEqual(getIntentSuggestions('customer', 'Order tracking').map(item => item.id), ['track-order', 'recent-orders', 'browse-products'])
})

test('every suggestion phrase resolves through the existing role-allowlisted command interpreter', () => {
  for (const role of ['owner', 'customer']) {
    for (const section of role === 'owner' ? ['Dashboard', 'Orders', 'Inventory'] : ['Home', 'Wishlist', 'Order tracking']) {
      for (const suggestion of getIntentSuggestions(role, section)) {
        const result = analyzeRuleBasedCommand(suggestion.command, role)
        assert.deepEqual(result, { status: 'matched', id: suggestion.intentId }, `${role}/${section}: ${suggestion.command}`)
      }
    }
  }
})

test('suggestion phrases remain eligible under the authenticated route role, not a frontend role value', () => {
  for (const suggestion of getIntentSuggestions('customer', 'Home')) {
    if (suggestion.intentId === 'recent-orders') continue
    assert.equal(analyzeRuleBasedCommand(suggestion.command, 'owner').status, 'unsupported', suggestion.command)
  }
  for (const suggestion of getIntentSuggestions('owner', 'Dashboard')) {
    if (suggestion.intentId === 'recent-orders') continue
    assert.equal(analyzeRuleBasedCommand(suggestion.command, 'customer').status, 'unsupported', suggestion.command)
  }
})
