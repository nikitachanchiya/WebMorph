import test from 'node:test'
import assert from 'node:assert/strict'
import { recognizeFollowup } from '../../shared/commandRecognition.mjs'
import { clearCommandContext, getCommandContext, resetCommandContextsForTests, setCommandContext } from '../src/commands/contextStore.js'

test('recognizes supported, deterministic follow-up phrases', () => {
  for (const [text, kind] of [
    ['Show their prices too', 'prices'], ['What about its price?', 'prices'],
    ['Which one has the lowest stock?', 'lowest-stock'], ['Show more recent customers', 'more'],
    ['Track the first one', 'track'], ['Show its details', 'details'], ['Show their details', 'details'],
    ['Go back', 'back'],
  ]) assert.equal(recognizeFollowup(text)?.kind, kind, text)
  assert.equal(recognizeFollowup('Add this product to my cart'), null)
  assert.equal(recognizeFollowup('What is the weather?'), null)
})

test('command contexts are private to authenticated user key and role, expire and clear', () => {
  resetCommandContextsForTests()
  const now = 10_000
  const ownerId = '64b000000000000000000001'
  const customerId = '64b000000000000000000002'
  setCommandContext(ownerId, 'owner', 'low-stock', { products: [customerId, 'not-an-object-id'] }, 0, now)
  assert.deepEqual(getCommandContext(ownerId, 'owner', now).entities.products, [customerId])
  assert.equal(getCommandContext(ownerId, 'customer', now), null)
  assert.equal(getCommandContext(customerId, 'customer', now), null)
  assert.equal(getCommandContext(ownerId, 'owner', now + 30 * 60 * 1000), null)
  setCommandContext(ownerId, 'owner', 'low-stock', { products: [customerId] }, 0, now)
  clearCommandContext(ownerId)
  assert.equal(getCommandContext(ownerId, 'owner', now), null)
})
