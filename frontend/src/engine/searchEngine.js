import { customers, orders, products } from '../data/mockData.js'

export function searchMockData(query, role = 'owner') {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const productResults = products.filter(p => [p.name, p.sku, p.category].some(value => value.toLowerCase().includes(q))).map(item => ({ kind: 'Product', title: item.name, detail: `${item.category} · ${item.sku}`, page: role === 'owner' ? 'Products' : 'Browse products' }))
  const customerResults = role === 'owner' ? customers.filter(c => [c.name, c.email].some(value => value.toLowerCase().includes(q))).map(item => ({ kind: 'Customer', title: item.name, detail: `${item.email} · ${item.orders} orders`, page: 'Customers' })) : []
  const orderResults = role === 'owner' ? orders.filter(o => [o.id, o.customer, o.status].some(value => value.toLowerCase().includes(q))).map(item => ({ kind: 'Order', title: item.id, detail: `${item.customer} · ${item.status}`, page: 'Orders' })) : []
  return [...productResults, ...customerResults, ...orderResults].slice(0, 7)
}
