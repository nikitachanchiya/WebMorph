import { useEffect, useState } from 'react'
import { ArrowRight, Box, CircleDollarSign, Package, Plus, ShoppingCart, Users } from 'lucide-react'
import { apiRequest } from '../services/api'
import StatCard from '../components/StatCard'
import { formatCurrency as money } from '../utils/currency'
import { OwnerHelp, OwnerSettings } from './OwnerUtilities'
import DashboardCustomization from '../components/DashboardCustomization'
import { dashboardWidgets, defaultDashboardPreferences, validateDashboardPreferences } from '../../../shared/dashboardPreferences.mjs'

const panel = 'rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card sm:p-6'

function OwnerCommandResults({ intent, onClearCommand }) {
  const { id } = intent.intent
  const data = intent.data
  const title = intent.intent.label
  const orders = ['pending-orders', 'recent-orders'].includes(id) ? data.orders : data.recentOrders
  const renderWidget = widget => {
    if (widget === 'sales' && ['today-sales', 'monthly-revenue'].includes(id)) return <section key={widget} className={panel}><h2 className="display mb-4 text-lg font-bold">{id === 'today-sales' ? "Today's sales" : 'This month’s revenue'}</h2><div className="grid gap-4 sm:grid-cols-2"><StatCard label="Revenue" value={money(data.revenue || 0)} icon={CircleDollarSign} tone="indigo" note="Successful INR payments"/><StatCard label="Paid orders" value={data.paidOrders || 0} icon={ShoppingCart} tone="teal" note="Recorded in this period"/></div></section>
    if (widget === 'orders') return <section key={widget} className={panel}><h2 className="display mb-3 text-lg font-bold">{id === 'pending-orders' ? 'Pending orders' : id === 'recent-orders' ? 'Recent orders' : 'Orders in this period'}</h2>{orders?.length ? <div className="divide-y">{orders.map(order=><article key={order._id} className="flex flex-wrap items-center gap-3 py-3 text-sm"><Package size={16} className="text-indigo-500"/><div className="min-w-[150px] flex-1"><b>{order.orderNumber}</b><p className="text-xs text-slate-500">{order.customer?.name || 'Customer'} · {new Date(order.placedAt).toLocaleString('en-IN')}</p></div><span className="capitalize text-slate-500">{order.status}</span><b>{money(order.totalAmount)}</b></article>)}</div> : <p className="py-5 text-sm text-slate-500">{id === 'pending-orders' ? 'No pending orders.' : id === 'recent-orders' ? 'No orders have been placed yet.' : 'No orders recorded in this period.'}</p>}</section>
    if (widget === 'products' && id === 'low-stock') return <section key={widget} className={panel}><h2 className="display mb-3 text-lg font-bold">Low-stock products</h2>{data.products?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-xs"><thead><tr className="text-[10px] uppercase text-slate-400"><th className="p-3">Product</th><th>SKU</th><th>Category</th><th>Stock</th><th>Price</th></tr></thead><tbody>{data.products.map(product=><tr key={product._id} className="border-t"><td className="p-3"><div className="flex items-center gap-2"><img src={product.imageUrl} alt="" className="h-10 w-10 rounded-md bg-slate-50 object-contain"/><b>{product.name}</b></div></td><td>{product.sku}</td><td>{product.category?.name || '—'}</td><td className="font-semibold text-amber-700">{product.stock} / {product.lowStockThreshold}</td><td>{money(product.price)}</td></tr>)}</tbody></table></div> : <p className="py-5 text-sm text-slate-500">No active products are at or below their stock threshold.</p>}</section>
    if (widget === 'customers' && id === 'recent-customers') return <section key={widget} className={panel}><h2 className="display mb-3 text-lg font-bold">Recent customers</h2>{data.customers?.length ? <div className="divide-y">{data.customers.map(customer=><article key={customer._id} className="flex flex-wrap items-center gap-3 py-3 text-sm"><Users size={16} className="text-indigo-500"/><div className="min-w-0 flex-1"><b className="block truncate">{customer.name}</b><span className="text-xs text-slate-500">{customer.email}</span></div><span className="text-xs text-slate-500">{customer.orderCount} orders · last {new Date(customer.lastOrderAt).toLocaleDateString('en-IN')}</span></article>)}</div> : <p className="py-5 text-sm text-slate-500">No customers have placed an order yet.</p>}</section>
    return null
  }
  return <div className="mx-auto max-w-[1440px] space-y-5 p-5 sm:p-8"><header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">COMMAND VIEW</p><h1 className="display mt-1 text-3xl font-extrabold">{title}</h1><p className="mt-2 text-sm text-slate-500">Live results from your store data.</p></div><button onClick={onClearCommand} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Return to dashboard</button></header>{intent.fallback && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Live results are unavailable while the backend is disconnected.</p>}{intent.ui.focus.map(renderWidget)}</div>
}

function OwnerHomeWidget({ widget, data, stats, onNavigate }) {
  if (widget === 'revenue') return <div className="xl:col-span-1"><StatCard label="Revenue · INR" value={money(stats.revenue)} icon={CircleDollarSign} tone="indigo" note="Paid sales in INR"/>{stats.legacyUsdRevenue > 0 && <p className="mt-2 rounded-lg bg-amber-50 p-3 text-[11px] text-amber-800">Preserved demo sales are stored in a legacy currency and excluded from INR revenue. Run the explicit currency migration after choosing a conversion rate.</p>}</div>
  if (widget === 'orders') return <StatCard label="Orders" value={stats.orders || 0} icon={ShoppingCart} tone="teal" note={`${stats.pendingOrders || 0} need attention`}/>
  if (widget === 'customers') return <StatCard label="Customers" value={stats.customers || 0} icon={Users} tone="amber" note="All store records"/>
  if (widget === 'inventory') return <StatCard label="Inventory units" value={stats.inventoryUnits || 0} icon={Box} tone="rose" note={`${stats.lowStock || 0} low-stock products`}/>
  if (widget === 'revenueTrend') return <section className={`${panel} xl:col-span-2`}><h2 className="display text-base font-bold">Delivered revenue · last 7 days (INR)</h2><div className="mt-5 flex h-44 items-end gap-2">{(data?.trend || []).map(day => <div key={day.day} className="flex h-full flex-1 flex-col justify-end gap-2 text-center"><div title={money(day.value)} style={{ height: `${Math.max(4, 100 * day.value / Math.max(...(data?.trend || []).map(item => item.value), 1))}%` }} className="rounded-t-md bg-indigo-500"/><span className="text-[10px] text-slate-400">{day.day}</span></div>)}{!data?.trend?.length && <p className="m-auto text-sm text-slate-400">No completed sales in this period.</p>}</div></section>
  if (widget === 'recentOrders') return <section className={`${panel} xl:col-span-2`}><div className="mb-4 flex justify-between"><h2 className="display text-base font-bold">Recent orders</h2><button onClick={() => onNavigate('Orders')} className="text-xs font-semibold text-indigo-600">All orders <ArrowRight size={13} className="inline"/></button></div>{(data?.recentOrders || []).map(order => <div key={order._id} className="flex items-center gap-3 border-t py-3 text-xs"><Package size={16} className="text-indigo-500"/><span className="flex-1 font-semibold">{order.orderNumber} · {order.customer?.name || 'Customer'}</span><span>{order.status}</span><b>{money(order.totalAmount)}</b></div>)}{!data?.recentOrders?.length && <p className="text-sm text-slate-400">No orders yet.</p>}</section>
  if (widget === 'recentCustomers') return <section className={`${panel} xl:col-span-4`}><h2 className="display mb-3 text-base font-bold">Recent customer activity</h2>{(data?.recentCustomers || []).map(customer => <span key={customer._id} className="mr-2 inline-flex rounded-full bg-indigo-50 px-3 py-2 text-xs text-indigo-700">{customer.name} · {customer.email}</span>)}{!data?.recentCustomers?.length && <p className="text-sm text-slate-400">No customers yet.</p>}</section>
  return null
}

function ProductManager({ refresh, openCreate = false }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [archivingId, setArchivingId] = useState('')
  const [formOpen, setFormOpen] = useState(openCreate)
  const blank = { name: '', sku: '', description: '', imageUrl: '', category: '', price: '', stock: '', lowStockThreshold: 10 }
  const [form, setForm] = useState(blank)

  async function load() {
    const [productResult, categoryResult] = await Promise.all([apiRequest('/api/owner/products'), apiRequest('/api/owner/categories')])
    setProducts(productResult.products)
    setCategories(categoryResult.categories)
    if (openCreate) setForm(current => ({ ...current, category: current.category || categoryResult.categories[0]?._id || '' }))
  }
  useEffect(() => { load().catch(requestError => setError(requestError.message)) }, [])
  useEffect(() => { if (openCreate) setFormOpen(true) }, [openCreate])

  function start(product) {
    setEditing(product?._id || null)
    setForm(product ? { name: product.name, sku: product.sku, description: product.description, imageUrl: product.imageUrl || '', category: product.category?._id || '', price: product.price, stock: product.stock, lowStockThreshold: product.lowStockThreshold } : { ...blank, category: categories[0]?._id || '' })
    setFormOpen(true); setError(''); setSuccess('')
  }
  async function submit(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true); setError(''); setSuccess('')
    try {
      const payload = { ...form, name: form.name.trim(), sku: form.sku.trim(), description: form.description.trim(), imageUrl: form.imageUrl.trim(), price: Number(form.price), stock: Number(form.stock), lowStockThreshold: Number(form.lowStockThreshold) }
      await apiRequest(editing ? `/api/owner/products/${editing}` : '/api/owner/products', { method: editing ? 'PATCH' : 'POST', body: payload })
      await load(); refresh()
      setForm(blank); setEditing(null); setFormOpen(false)
      setSuccess(editing ? 'Product changes saved.' : 'Product created and added to your catalogue.')
    } catch (requestError) { setError(requestError.message) }
    finally { setSaving(false) }
  }
  async function archive(id) {
    if (!window.confirm('Archive this product? It will be hidden from customers and existing order history will be preserved.')) return
    setArchivingId(id); setError(''); setSuccess('')
    try { await apiRequest(`/api/owner/products/${id}`, { method: 'DELETE' }); await load(); refresh(); setSuccess('Product archived and removed from the customer catalogue.') }
    catch (requestError) { setError(requestError.message) }
    finally { setArchivingId('') }
  }

  return <div className="space-y-5"><section className={panel}><div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="display text-lg font-bold">Product catalog</h2><p className="text-xs text-slate-500">{products.length} active products</p></div><button onClick={() => start(null)} className="shrink-0 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white"><Plus size={14} className="mr-1 inline"/>Add product</button></div>
    {error && <p role="alert" className="mb-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}{success && <p role="status" className="mb-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">{success}</p>}
    {formOpen && <form onSubmit={submit} className="mb-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><h3 className="display font-bold sm:col-span-2">{editing ? 'Edit product' : 'Create product'}</h3><label className="text-xs font-semibold">Product name<input required minLength="2" maxLength="140" value={form.name} onChange={event=>setForm({...form,name:event.target.value})} className="field mt-1"/></label><label className="text-xs font-semibold">SKU<input required pattern="[A-Za-z0-9_-]{2,40}" title="2–40 letters, numbers, underscores, or hyphens" value={form.sku} onChange={event=>setForm({...form,sku:event.target.value})} className="field mt-1"/></label><label className="text-xs font-semibold sm:col-span-2">Description<textarea required maxLength="1200" value={form.description} onChange={event=>setForm({...form,description:event.target.value})} className="field mt-1"/></label><label className="text-xs font-semibold sm:col-span-2">Product image URL<input required type="url" pattern="https://.+" title="Use an HTTPS image URL" placeholder="https://…" value={form.imageUrl} onChange={event=>setForm({...form,imageUrl:event.target.value})} className="field mt-1"/></label><label className="text-xs font-semibold">Category<select required value={form.category} onChange={event=>setForm({...form,category:event.target.value})} className="field mt-1"><option value="" disabled>Select category</option>{categories.map(category=><option key={category._id} value={category._id}>{category.name}</option>)}</select></label><label className="text-xs font-semibold">Price (₹)<input required type="number" min="0.01" max="1000000" step="0.01" value={form.price} onChange={event=>setForm({...form,price:event.target.value})} className="field mt-1"/></label><label className="text-xs font-semibold">Stock quantity<input required type="number" min="0" step="1" value={form.stock} onChange={event=>setForm({...form,stock:event.target.value})} className="field mt-1"/></label><label className="text-xs font-semibold">Low-stock warning at<input required type="number" min="0" step="1" value={form.lowStockThreshold} onChange={event=>setForm({...form,lowStockThreshold:Number(event.target.value)})} className="field mt-1"/></label><div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={saving} className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">{saving?'Saving…':editing?'Save changes':'Create product'}</button><button type="button" disabled={saving} onClick={()=>{setForm(blank);setEditing(null);setFormOpen(false);setError('')}} className="rounded-lg border px-4 py-2 text-xs disabled:opacity-60">Cancel</button></div></form>}
    <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-xs"><thead><tr className="text-[10px] uppercase text-slate-400"><th className="p-3">Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>{products.map(product=><tr key={product._id} className="border-t"><td className="p-3"><div className="flex items-center gap-2"><img src={product.imageUrl} alt="" className="h-10 w-10 rounded-md bg-slate-50 object-contain"/><b>{product.name}</b></div></td><td>{product.sku}</td><td>{product.category?.name}</td><td>{money(product.price)}</td><td>{product.stock}</td><td className="space-x-3"><button onClick={()=>start(product)} className="text-indigo-600">Edit</button><button disabled={archivingId===product._id} onClick={()=>archive(product._id)} className="text-rose-600 disabled:opacity-50">{archivingId===product._id?'Archiving…':'Archive'}</button></td></tr>)}</tbody></table>{!products.length&&<p className="p-6 text-sm text-slate-500">No products yet. Add your first product to publish it to customers.</p>}</div></section></div>
}

export default function OwnerDashboard({ onNavigate, intent, onClearCommand, section, openProductForm = false, user, onUserUpdate, dashboardPreferences, onDashboardPreferencesChange }) {
  const [data, setData] = useState(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true)
  const [statusSuccess, setStatusSuccess] = useState('')
  const refresh = () => { setLoading(true); apiRequest('/api/owner/dashboard').then(setData).catch(e=>setError(e.message)).finally(()=>setLoading(false)) }
  useEffect(()=>{ refresh() },[])
  const [rows, setRows] = useState([])
  useEffect(()=>{ if (!section || ['Dashboard','Analytics','Reports'].includes(section)) return; const path={Orders:'/api/owner/orders',Customers:'/api/owner/customers',Payments:'/api/owner/payments',Reviews:'/api/owner/reviews'}[section]; if(path) { setRows([]); apiRequest(path).then(value=>setRows(value.orders||value.customers||value.payments||value.reviews||[])).catch(e=>setError(e.message)) } },[section])
  const [updatingOrderId, setUpdatingOrderId] = useState('')
  async function updateStatus(id,status) { setUpdatingOrderId(id); setError(''); setStatusSuccess(''); try { const result = await apiRequest(`/api/owner/orders/${id}`,{method:'PATCH',body:{status}}); setRows(await apiRequest('/api/owner/orders').then(x=>x.orders)); setStatusSuccess(`${result.order.orderNumber} status updated to ${status}.`) } catch(e){setError(e.message)} finally { setUpdatingOrderId('') } }
  if (intent?.intent?.id && ['today-sales', 'low-stock', 'pending-orders', 'recent-orders', 'monthly-revenue', 'recent-customers'].includes(intent.intent.id)) return <OwnerCommandResults intent={intent} onClearCommand={onClearCommand}/>
  if (section === 'Settings') return <OwnerSettings user={user} onUserUpdate={onUserUpdate}/>
  if (section === 'Help') return <OwnerHelp/>
  if (section === 'Products' || section === 'Inventory') return <div className="mx-auto max-w-[1440px] p-5 sm:p-8"><ProductManager refresh={refresh} openCreate={openProductForm}/></div>
  if (loading) return <div className="p-8 text-sm text-slate-500">Loading live store data…</div>
  if (error && !data) return <div role="alert" className="m-8 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
  if (section && !['Dashboard','Analytics','Reports'].includes(section)) return <div className="mx-auto max-w-[1440px] space-y-4 p-5 sm:p-8"><h1 className="display text-2xl font-bold">{section}</h1>{error&&<p role="alert" className="text-sm text-rose-700">{error}</p>}{statusSuccess&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{statusSuccess}</p>}<section className={panel}><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-xs"><thead><tr className="text-[10px] uppercase text-slate-400">{(section==='Orders'?['Order','Customer','Placed','Status','Total','Update']:section==='Customers'?['Customer','Email','Orders','Spend']:section==='Payments'?['Order','Customer','Amount','Method','Status']:['Product','Customer','Rating','Review']).map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r._id||i} className="border-t"><td className="p-3 font-semibold">{r.orderNumber||r.name||r.order?.orderNumber||r.product?.name}</td>{section==='Orders'&&<><td>{r.customer?.name}</td><td>{new Date(r.placedAt).toLocaleDateString('en-IN')}</td><td className="capitalize">{r.status}</td><td>{money(r.totalAmount)}</td><td><select aria-label={`Update ${r.orderNumber} status`} disabled={updatingOrderId===r._id} value={r.status} onChange={e=>updateStatus(r._id,e.target.value)} className="rounded border p-1 disabled:opacity-50">{['pending','processing','shipped','delivered','cancelled'].map(s=><option key={s}>{s}</option>)}</select></td></>}{section==='Customers'&&<><td>{r.email}</td><td>{r.orders}</td><td>{money(r.spend)}</td></>}{section==='Payments'&&<><td>{r.customer?.name}</td><td>{money(r.amount)}</td><td>{r.method}</td><td>{r.status}</td></>}{section==='Reviews'&&<><td>{r.customer?.name}</td><td>{r.rating}/5</td><td>{r.title} — {r.comment}{r.verifiedPurchase&&<span className="ml-2 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">Verified Purchase</span>}</td></>}</tr>)}</tbody></table>{!rows.length&&<p className="p-6 text-sm text-slate-500">No {section.toLowerCase()} found.</p>}</div></section></div>
  const stats = data?.stats || {}
  const preferences = validateDashboardPreferences(dashboardPreferences, 'owner') || defaultDashboardPreferences('owner')
  const visibleWidgets = preferences.widgetOrder.filter(key => preferences.visibleWidgets.includes(key) && dashboardWidgets.owner.some(widget => widget.key === key))
  return <div className="mx-auto max-w-[1440px] space-y-6 p-5 sm:p-8">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="mb-1 text-xs text-slate-400">Live business overview</p><h1 className="display text-3xl font-extrabold">Store performance</h1><p className="mt-1 text-sm text-slate-500">Your metrics are calculated from the store database.</p></div><button onClick={() => onNavigate('Products', { openCreate: true })} className="rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white"><Plus size={15} className="mr-1 inline"/>Add product</button></div>
    <DashboardCustomization role="owner" preferences={preferences} onChange={onDashboardPreferencesChange}/>
    {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{visibleWidgets.map(widget => <OwnerHomeWidget key={widget} widget={widget} data={data} stats={stats} onNavigate={onNavigate}/>)}</div>
  </div>
}
