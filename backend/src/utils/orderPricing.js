export function calculateOrderTotals(subtotal) {
  const safeSubtotal = Number(Number(subtotal).toFixed(2))
  const tax = Number((safeSubtotal * 0.08).toFixed(2))
  const shipping = safeSubtotal >= 8000 ? 0 : 199
  return {
    subtotal: safeSubtotal,
    tax,
    shipping,
    totalAmount: Number((safeSubtotal + tax + shipping).toFixed(2)),
  }
}
