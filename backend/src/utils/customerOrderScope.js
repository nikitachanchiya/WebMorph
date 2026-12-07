export function customerOrderScope(authenticatedUser) {
  if (!authenticatedUser?._id) throw new Error('An authenticated customer is required to scope order history.')
  return { customer: authenticatedUser._id }
}
