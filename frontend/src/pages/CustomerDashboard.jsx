import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Heart, PackageCheck, Search, ShoppingBag, ShoppingCart, Sparkles, Star, Trash2, Truck } from 'lucide-react'
import { apiRequest } from '../services/api'
import { formatCurrency as money } from '../utils/currency'
import { checkoutTotals } from '../utils/checkoutTotals'
import ProfileFields from '../components/ProfileFields'
import DashboardCustomization from '../components/DashboardCustomization'
import { dashboardWidgets, defaultDashboardPreferences, validateDashboardPreferences } from '../../../shared/dashboardPreferences.mjs'

const card = 'rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card sm:p-6'
const fallbackImage = (product, index = 0) => {
  const colors = ['#dbeafe', '#fef3c7', '#dcfce7', '#fce7f3', '#ede9fe', '#ffedd5']
  const color = colors[index % colors.length]
  const label = (product?.name || 'WebMorph product').replace(/[<>&"']/g, '').slice(0, 42)
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="${color}"/><rect x="90" y="64" width="460" height="300" rx="32" fill="white" opacity=".72"/><path d="M245 285h150l-14-92h-122z" fill="#7c8ba5"/><circle cx="320" cy="173" r="34" fill="#a8b5c9"/><text x="320" y="415" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#334155">${label}</text></svg>`)}`
}

function ProductCard({ product, index, onOpen, onAdd, isWishlisted, onWishlist }) {
  const [image, setImage] = useState(product.imageUrl || fallbackImage(product, index))
  useEffect(() => setImage(product.imageUrl || fallbackImage(product, index)), [product.imageUrl, product.name, index])
  return <article className="group overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-lg">
    <div className="relative"><button onClick={() => onOpen(product)} className="block h-52 w-full overflow-hidden bg-slate-50 p-4" aria-label={`View ${product.name}`}>
      <img src={image} onError={() => setImage(fallbackImage(product, index))} alt={product.name} loading="lazy" className="h-full w-full object-contain mix-blend-multiply transition duration-300 group-hover:scale-105" />
    </button><button type="button" onClick={() => onWishlist(product)} aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`} aria-pressed={isWishlisted} className={`absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/95 shadow transition hover:scale-105 ${isWishlisted ? 'text-rose-600' : 'text-slate-500 hover:text-rose-600'}`}><Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} className="transition-transform duration-200"/></button></div>
    <div className="p-4">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-600">{product.category?.name}</p>
      <button onClick={() => onOpen(product)} className="mt-1 block text-left text-sm font-bold text-slate-800 hover:text-indigo-700">{product.name}</button>
      <div className="mt-2 flex items-center gap-1 text-amber-500"><Star size={13} fill="currentColor"/><span className="text-[11px] font-semibold text-slate-600">{product.averageRating ? product.averageRating.toFixed(1) : 'New'}</span>{product.reviewCount > 0 && <span className="text-[10px] text-slate-400">({product.reviewCount})</span>}</div>
      <div className="mt-3 flex items-center justify-between"><div><b className="text-base">{money(product.price)}</b><p className={`mt-0.5 text-[10px] ${product.stock < 5 ? 'text-amber-600' : 'text-slate-400'}`}>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</p></div><button disabled={!product.stock} onClick={() => onAdd(product)} className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600 transition hover:bg-indigo-600 hover:text-white disabled:opacity-40" aria-label={`Add ${product.name} to cart`}><ShoppingBag size={16}/></button></div>
    </div>
  </article>
}

function CustomerHomeWidget({ widget, categories, products, orders, ordersLoading, wishlist, query, setQuery, category, setCategory, cartCount, cartTotal, onNavigate, onOpen, onAdd, onWishlist, wishlistedIds }) {
  if (widget === 'hero') return <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#202e58] via-[#354bb0] to-[#6877f4] px-7 py-9 text-white sm:px-10 sm:py-12"><div className="absolute -right-12 -top-20 h-80 w-80 rounded-full border border-white/15"/><div className="relative max-w-xl"><span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-semibold"><Sparkles size={12}/> WEBMORPH MARKETPLACE</span><h1 className="display text-3xl font-extrabold sm:text-[42px]">Thoughtful finds for<br/>everyday living.</h1><p className="mt-3 max-w-md text-sm leading-relaxed text-indigo-100">Shop considered essentials across tech, home, wellness and more. Free shipping on orders over ₹8,000.</p><button onClick={() => onNavigate('Browse products')} className="mt-6 rounded-xl bg-white px-5 py-3 text-xs font-bold text-indigo-700">Shop the collection <ArrowRight size={14} className="ml-1 inline"/></button></div></section>
  if (widget === 'benefits') return <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-white p-4 shadow-card"><b className="text-sm">Free delivery</b><p className="mt-1 text-xs text-slate-500">On qualifying orders over ₹8,000</p></div><div className="rounded-2xl bg-white p-4 shadow-card"><b className="text-sm">Thoughtfully selected</b><p className="mt-1 text-xs text-slate-500">Useful products for everyday life</p></div><div className="rounded-2xl bg-white p-4 shadow-card"><b className="text-sm">Order updates</b><p className="mt-1 text-xs text-slate-500">Track purchases from your account</p></div></div>
  if (widget === 'categories') return <section><div className="mb-3 flex items-end justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-500">Shop by department</p><h2 className="display mt-1 text-xl font-extrabold">Explore categories</h2></div><button onClick={() => onNavigate('Browse products')} className="text-xs font-semibold text-indigo-600">View all</button></div><div className="flex flex-wrap gap-2">{categories.map(item => <button key={item._id} onClick={() => { setCategory(item._id); onNavigate('Browse products') }} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:bg-indigo-50">{item.name}</button>)}</div></section>
  if (widget === 'orders') return <section className={card}><div className="mb-3 flex items-end justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-500">ACCOUNT</p><h2 className="display mt-1 text-xl font-extrabold">Your recent orders</h2></div><button onClick={() => onNavigate('My orders')} className="text-xs font-semibold text-indigo-600">All orders</button></div>{ordersLoading ? <p className="py-4 text-sm text-slate-500">Loading your orders…</p> : orders.length ? <div className="divide-y">{orders.slice(0, 3).map(order => <article key={order._id} className="flex flex-wrap items-center gap-3 py-3"><PackageCheck size={17} className="text-indigo-600"/><div className="min-w-[160px] flex-1"><b className="text-sm">{order.orderNumber}</b><p className="text-xs text-slate-500">{new Date(order.placedAt).toLocaleDateString('en-IN')}</p></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs capitalize text-indigo-700">{order.status}</span><b className="text-sm">{money(order.totalAmount)}</b></article>)}</div> : <p className="py-4 text-sm text-slate-500">You haven't placed any orders yet.</p>}</section>
  if (widget === 'wishlist') return <section><div className="mb-3 flex items-end justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-rose-500">SAVED FOR LATER</p><h2 className="display mt-1 text-xl font-extrabold">Your wishlist</h2></div><button onClick={() => onNavigate('Wishlist')} className="text-xs font-semibold text-indigo-600">View wishlist</button></div>{wishlist.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{wishlist.slice(0, 4).map((product, index) => <ProductCard key={product._id} product={product} index={index} onOpen={onOpen} onAdd={onAdd} isWishlisted={wishlistedIds.has(String(product._id))} onWishlist={onWishlist}/>)}</div> : <p className={`${card} text-sm text-slate-500`}>Your wishlist is empty.</p>}</section>
  if (widget === 'products') return <section><div className="mb-4 flex items-end justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-500">Curated for you</p><h2 className="display mt-1 text-xl font-extrabold">Popular picks</h2></div><button onClick={() => onNavigate('Browse products')} className="text-xs font-semibold text-indigo-600">Browse all</button></div><div className="mb-4 flex flex-wrap gap-2"><label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border bg-white px-3"><Search size={16} className="text-slate-400"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search products" className="h-11 flex-1 text-sm outline-none"/></label><select value={category} onChange={event => setCategory(event.target.value)} className="field w-auto min-w-44"><option value="">All categories</option>{categories.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}</select>{cartCount > 0 && <button onClick={() => onNavigate('Cart')} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"><ShoppingCart size={14} className="mr-1 inline"/>{cartCount} items · {money(cartTotal)}</button>}</div>{products.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{products.slice(0, 8).map((product, index) => <ProductCard key={product._id} product={product} index={index} onOpen={onOpen} onAdd={onAdd} isWishlisted={wishlistedIds.has(String(product._id))} onWishlist={onWishlist}/>)}</div> : <div className={`${card} text-sm text-slate-500`}>No products match those filters.</div>}</section>
  return null
}

function CustomerCommandResults({ intent, onNavigate, onClearCommand, onOpen, onAdd, onWishlist, wishlistedIds }) {
  const data = intent.data
  const renderWidget = widget => {
    if (widget === 'orders') return <section key={widget} className={card}><h2 className="display text-lg font-bold">Your recent orders</h2>{data.orders?.length ? <div className="mt-3 divide-y">{data.orders.map(order=><article key={order._id} className="py-4"><div className="flex flex-wrap items-center gap-3"><PackageCheck size={18} className="text-indigo-600"/><div className="min-w-[180px] flex-1"><b className="text-sm">{order.orderNumber}</b><p className="mt-1 text-xs text-slate-500">{new Date(order.placedAt).toLocaleDateString('en-IN')} · {order.items.map(item=>`${item.productName} × ${item.quantity}`).join(', ')}</p></div><b className="text-sm">{money(order.totalAmount)}</b><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs capitalize text-indigo-700">{order.status}</span></div></article>)}</div> : <EmptyState message="You haven't placed any orders yet." onBrowse={()=>onNavigate('Browse products')}/>}</section>
    if (widget === 'tracking') return <section key={widget} className={card}><h2 className="display text-lg font-bold">Order tracking</h2>{data.orders?.length ? <div className="mt-3 divide-y">{data.orders.map(order=><article key={order._id} className="flex flex-wrap items-center gap-3 py-3"><Truck size={17} className="text-indigo-600"/><div className="min-w-[160px] flex-1"><b className="text-sm">{order.orderNumber}</b><p className="text-xs text-slate-500">Placed {new Date(order.placedAt).toLocaleDateString('en-IN')}</p></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs capitalize text-indigo-700">{order.status}</span><b className="text-sm">{money(order.totalAmount)}</b></article>)}</div> : <p className="mt-3 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">There are no orders to track.</p>}</section>
    if (widget === 'wishlist') return <section key={widget}><div className="mb-4"><p className="text-xs font-semibold uppercase tracking-widest text-rose-500">SAVED FOR LATER</p><h2 className="display mt-1 text-2xl font-extrabold">Your wishlist</h2></div>{data.wishlist?.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{data.wishlist.map((product,index)=><article key={product._id} className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card"><img src={product.imageUrl||fallbackImage(product,index)} onError={event=>{event.currentTarget.src=fallbackImage(product,index)}} alt={product.name} className="h-48 w-full bg-slate-50 object-contain p-4"/><div className="p-4"><p className="text-[10px] font-semibold uppercase text-indigo-600">{product.category?.name||'Product'}</p><b className="mt-1 block text-sm">{product.name}</b><p className="mt-2 font-bold">{money(product.price)}</p><p className={`mt-1 text-xs ${product.isActive&&product.stock>0?'text-emerald-700':'text-amber-700'}`}>{product.isActive&&product.stock>0?`${product.stock} in stock`:'Currently unavailable'}</p><div className="mt-4 flex gap-2"><button disabled={!product.isActive||!product.stock} onClick={()=>onAdd(product)} className="flex-1 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Add to Cart</button><button onClick={()=>onWishlist(product)} aria-label={`Remove ${product.name} from wishlist`} className="rounded-lg border px-3 py-2 text-xs font-semibold text-rose-600">Remove</button></div></div></article>)}</div> : <EmptyState message="Your wishlist is empty." onBrowse={()=>onNavigate('Browse products')}/>}</section>
    if (widget === 'products') return <section key={widget}><div className="mb-4"><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">SHOP</p><h2 className="display mt-1 text-2xl font-extrabold">Browse products</h2></div>{data.products?.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{data.products.map((product,index)=><ProductCard key={product._id} product={product} index={index} onOpen={onOpen} onAdd={onAdd} isWishlisted={wishlistedIds.has(String(product._id))} onWishlist={onWishlist}/>)}</div> : <EmptyState message="There are no available products right now." onBrowse={()=>onNavigate('Browse products')}/>}</section>
    return null
  }
  return <div className="space-y-5"><header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">COMMAND VIEW</p><h1 className="display mt-1 text-3xl font-extrabold">{intent.intent.label}</h1><p className="mt-2 text-sm text-slate-500">Results are scoped to your signed-in customer account.</p></div><button onClick={onClearCommand} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Return to shopping</button></header>{intent.fallback&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Live results are unavailable while the backend is disconnected.</p>}{intent.ui.focus.map(renderWidget)}</div>
}

export default function CustomerDashboard({ onNavigate, intent, section, user, onUserUpdate, onClearCommand, cart, setCart, dashboardPreferences, onDashboardPreferencesChange }) {
  const [catalog, setCatalog] = useState({ products: [], categories: [] })
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' })
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [detail, setDetail] = useState(null)
  const [review, setReview] = useState({ rating: 5, title: '', comment: '' })
  const [wishlist, setWishlist] = useState([])
  const [notice, setNotice] = useState('')
  const [reviewFormOpen, setReviewFormOpen] = useState(false)
  const [placingOrder, setPlacingOrder] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  async function loadCatalog(search = query, categoryId = category) {
    const data = await apiRequest(`/api/customer/catalog?search=${encodeURIComponent(search)}&category=${encodeURIComponent(categoryId)}`)
    setCatalog(data)
  }
  async function loadOrders() {
    setOrdersLoading(true)
    try {
      const result = await apiRequest('/api/customer/orders', { cache: 'no-store' })
      if (result.customerId !== user.id) throw new Error('Order history did not match the signed-in account. Refresh your session and try again.')
      setOrders(result.orders)
    } catch (e) { setOrders([]); setError(e.message) }
    finally { setOrdersLoading(false) }
  }
  async function loadWishlist() {
    const result = await apiRequest('/api/customer/wishlist')
    setWishlist(result.wishlist || [])
  }
  useEffect(() => {
    Promise.all([loadCatalog(), loadOrders(), loadWishlist()]).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [user.id])
  useEffect(() => {
    if (intent?.intent?.id === 'my-wishlist' && Array.isArray(intent.data?.wishlist)) setWishlist(intent.data.wishlist)
  }, [intent])
  useEffect(() => {
    const timer = setTimeout(() => loadCatalog(query, category).catch(e => setError(e.message)), 250)
    return () => clearTimeout(timer)
  }, [query, category])

  const products = catalog.products || []
  const wishlistedIds = useMemo(() => new Set(wishlist.map(product => String(product?._id)).filter(Boolean)), [wishlist])
  const count = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart])
  const total = useMemo(() => cart.reduce((sum, item) => sum + item.quantity * item.price, 0), [cart])
  const { tax: checkoutTax, shipping: checkoutShipping, totalAmount: checkoutTotal } = checkoutTotals(total)
  function add(product) {
    setCart(old => {
      const existing = old.find(item => item._id === product._id)
      return existing ? old.map(item => item._id === product._id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item) : [...old, { ...product, quantity: 1 }]
    })
  }
  async function toggleWishlist(product) {
    const alreadySaved = wishlistedIds.has(String(product._id))
    try {
      if (alreadySaved) {
        await apiRequest(`/api/customer/wishlist/${product._id}`, { method: 'DELETE' })
        setWishlist(current => current.filter(item => String(item._id) !== String(product._id)))
        setNotice(`${product.name} removed from your wishlist.`)
      } else {
        await apiRequest(`/api/customer/wishlist/${product._id}`, { method: 'POST', body: {} })
        setWishlist(current => current.some(item => String(item._id) === String(product._id)) ? current : [...current, product])
        setNotice(`${product.name} saved to your wishlist.`)
      }
      setError('')
    } catch (e) {
      setError(e.status === 401 ? 'Please sign in to save products to your wishlist.' : e.message)
    }
  }
  async function checkout() {
    if (!cart.length || placingOrder) return
    setPlacingOrder(true); setError('')
    try {
      const { order } = await apiRequest('/api/customer/checkout', { method: 'POST', body: { items: cart.map(item => ({ product: item._id, quantity: item.quantity })) } })
      setCart([])
      await Promise.all([loadCatalog(), loadOrders()])
      setDetail({ confirmation: order })
      onNavigate('Order confirmation')
    } catch (e) { setError(e.message) }
    finally { setPlacingOrder(false) }
  }
  async function openDetail(product) {
    try { setReviewFormOpen(false); setDetail(await apiRequest(`/api/customer/products/${product._id}`)) } catch (e) { setError(e.message) }
  }
  async function submitReview(event) {
    event.preventDefault()
    try {
      await apiRequest(`/api/customer/products/${detail.product._id}/reviews`, { method: 'POST', body: review })
      setDetail(await apiRequest(`/api/customer/products/${detail.product._id}`))
      setReview({ rating: 5, title: '', comment: '' })
      setReviewFormOpen(false)
      setNotice('Thanks for sharing your verified purchase review.')
    } catch (e) { setError(e.message) }
  }
  async function saveProfile(event) {
    event.preventDefault()
    setSavingProfile(true); setError('')
    try {
      const result = await apiRequest('/api/customer/profile', { method: 'PATCH', body: profile })
      setProfile(result.user); onUserUpdate?.(result.user); setNotice('Your profile was updated.')
    } catch (e) { setError(e.message) }
    finally { setSavingProfile(false) }
  }
  async function changePassword(event) {
    event.preventDefault()
    setError(''); setNotice('')
    if (password.newPassword !== password.confirmPassword) return setError('The new passwords do not match.')
    setSavingPassword(true)
    try {
      const result = await apiRequest('/api/customer/password', { method: 'PATCH', body: { currentPassword: password.currentPassword, newPassword: password.newPassword } })
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setNotice(result.message || 'Password updated successfully.')
    } catch (requestError) { setError(requestError.message) }
    finally { setSavingPassword(false) }
  }

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading your WebMorph store…</div>
  const orderSection = section === 'My orders' || section === 'Order tracking'
  const title = section === 'My orders' ? 'My orders' : section === 'Order tracking' ? 'Order tracking' : section === 'Profile' ? 'Your profile' : section === 'Cart' ? 'Your cart' : section === 'Checkout' ? 'Checkout' : section === 'Wishlist' ? 'Wishlist' : 'Browse the collection'
  const customerCommandMode = ['recent-orders', 'my-wishlist', 'browse-products'].includes(intent?.intent?.id)
  const homeDashboard = (section === 'Home' || !section) && !customerCommandMode
  const preferences = validateDashboardPreferences(dashboardPreferences, 'customer') || defaultDashboardPreferences('customer')
  const visibleWidgets = preferences.widgetOrder.filter(key => preferences.visibleWidgets.includes(key) && dashboardWidgets.customer.some(widget => widget.key === key))
  const renderHomeWidget = widget => <CustomerHomeWidget key={widget} widget={widget} categories={catalog.categories} products={products} orders={orders} ordersLoading={ordersLoading} wishlist={wishlist} query={query} setQuery={setQuery} category={category} setCategory={setCategory} cartCount={count} cartTotal={total} onNavigate={onNavigate} onOpen={openDetail} onAdd={add} onWishlist={toggleWishlist} wishlistedIds={wishlistedIds}/>

  return <div className="mx-auto max-w-[1440px] space-y-6 p-5 sm:p-8">
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}<button onClick={() => setError('')} className="ml-3 font-semibold">Dismiss</button></p>}
    {notice && <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}<button onClick={() => setNotice('')} className="ml-3 font-semibold">Dismiss</button></p>}

    {customerCommandMode ? <CustomerCommandResults intent={intent} onNavigate={onNavigate} onClearCommand={onClearCommand} onOpen={openDetail} onAdd={add} onWishlist={toggleWishlist} wishlistedIds={wishlistedIds}/> : <>
    {section === 'Order confirmation' && detail?.confirmation && <section className={`${card} text-center`}><PackageCheck size={42} className="mx-auto text-emerald-600"/><h1 className="display mt-3 text-2xl font-extrabold">Order confirmed</h1><p className="mt-2 text-sm text-slate-500">Order {detail.confirmation.orderNumber} was placed successfully.</p><p className="mt-2 text-lg font-bold">{money(detail.confirmation.totalAmount)}</p><button onClick={() => { setDetail(null); onNavigate('My orders') }} className="mt-4 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white">View your order</button></section>}

    {homeDashboard && <>
      <DashboardCustomization role="customer" preferences={preferences} onChange={onDashboardPreferencesChange}/>
      {visibleWidgets.map(renderHomeWidget)}
    </>}

    {!homeDashboard && ['Browse products', undefined, 'Cart', 'Checkout'].includes(section) && <section>
      {(section === 'Home' || !section) ? <div className="mb-4 flex items-end justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-500">Curated for you</p><h2 className="display mt-1 text-xl font-extrabold">Popular picks</h2></div><button onClick={() => onNavigate('Browse products')} className="text-xs font-semibold text-indigo-600">Browse all</button></div> : <div className="mb-4"><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">SHOP</p><h1 className="display mt-1 text-3xl font-extrabold">{title}</h1></div>}
      {section !== 'Cart' && section !== 'Checkout' && <div className="mb-4 flex flex-wrap gap-2"><label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border bg-white px-3"><Search size={16} className="text-slate-400"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search products" className="h-11 flex-1 text-sm outline-none"/></label><select value={category} onChange={event => setCategory(event.target.value)} className="field w-auto min-w-44"><option value="">All categories</option>{catalog.categories.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}</select>{count > 0 && <button onClick={() => onNavigate('Cart')} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"><ShoppingCart size={14} className="mr-1 inline"/>{count} items · {money(total)}</button>}</div>}
      {section === 'Cart' && (cart.length ? <section className={card}><div className="divide-y">{cart.map((item,index) => <div key={item._id} className="flex flex-wrap items-center gap-4 py-4"><img src={item.imageUrl||fallbackImage(item,index)} onError={event=>{event.currentTarget.src=fallbackImage(item,index)}} alt={item.name} className="h-20 w-20 rounded-xl bg-slate-50 object-contain p-2"/><div className="min-w-[130px] flex-1"><b className="text-sm">{item.name}</b><p className="mt-1 text-xs text-slate-500">{money(item.price)} each</p></div><label className="text-xs text-slate-500">Qty <select value={item.quantity} onChange={event=>setCart(old=>old.map(row=>row._id===item._id?{...row,quantity:Number(event.target.value)}:row))} className="ml-2 rounded-lg border p-2">{Array.from({length:Math.min(item.stock,50)},(_,index)=><option key={index+1} value={index+1}>{index+1}</option>)}</select></label><b>{money(item.price*item.quantity)}</b><button onClick={()=>setCart(old=>old.filter(row=>row._id!==item._id))} aria-label={`Remove ${item.name}`} className="text-rose-600"><Trash2 size={16}/></button></div>)}</div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><div><p className="text-xs text-slate-500">Subtotal</p><b className="text-lg">{money(total)}</b><p className="text-[10px] text-slate-400">Shipping and tax calculated at checkout.</p></div><button onClick={()=>onNavigate('Checkout')} className="rounded-xl bg-brand px-5 py-3 text-xs font-bold text-white">Continue to checkout <ArrowRight size={14} className="ml-1 inline"/></button></div></section> : <EmptyState message="Your cart is empty." onBrowse={()=>onNavigate('Browse products')}/>)}
      {section === 'Checkout' && (cart.length ? <section className={card}><h2 className="display mb-4 text-lg font-bold">Order summary</h2>{cart.map(item=><div key={item._id} className="flex justify-between border-t py-3 text-sm"><span>{item.name} × {item.quantity}</span><b>{money(item.price*item.quantity)}</b></div>)}<div className="space-y-2 border-t pt-4 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{money(total)}</span></div><div className="flex justify-between"><span>Tax</span><span>{money(checkoutTax)}</span></div><div className="flex justify-between"><span>Shipping</span><span>{checkoutShipping===0?'Free':money(checkoutShipping)}</span></div><div className="flex justify-between border-t pt-3 text-base font-bold"><span>Total</span><span>{money(checkoutTotal)}</span></div></div><p className="mt-3 text-xs text-slate-500">Demo checkout records payment using the existing wallet method.</p><button disabled={placingOrder} onClick={checkout} className="mt-5 w-full rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{placingOrder?'Placing order…':`Place order · ${money(checkoutTotal)}`}</button></section> : <EmptyState message="Your cart is empty." onBrowse={()=>onNavigate('Browse products')}/>)}
      {section !== 'Cart' && section !== 'Checkout' && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{products.slice(0,section==='Home'||!section?8:products.length).map((product,index)=><ProductCard key={product._id} product={product} index={index} onOpen={openDetail} onAdd={add} isWishlisted={wishlistedIds.has(String(product._id))} onWishlist={toggleWishlist}/>)}</div>}
      {section !== 'Cart' && section !== 'Checkout' && !products.length && <div className={`${card} text-sm text-slate-500`}>No products match those filters.</div>}
    </section>}

    {orderSection && <section className={card}><h1 className="display text-2xl font-extrabold">{title}</h1>{ordersLoading ? <p className="mt-4 text-sm text-slate-500">Loading your orders…</p> : orders.length ? <div className="mt-4 divide-y">{orders.map(order=><article key={order._id} className="flex flex-wrap items-center gap-3 py-4"><PackageCheck size={18} className="text-indigo-600"/><div className="min-w-[180px] flex-1"><b className="text-sm">{order.orderNumber}</b><p className="mt-1 text-xs text-slate-500">{new Date(order.placedAt).toLocaleDateString('en-IN')} · {order.items.map(item=>`${item.productName} × ${item.quantity}`).join(', ')}</p></div><b className="text-sm">{money(order.totalAmount)}</b><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs capitalize text-indigo-700">{order.status}</span>{section==='Order tracking'&&<Truck size={16} className="text-slate-500"/>}</article>)}</div> : <EmptyState message={section==='My orders'?"You haven't placed any orders yet.":'There are no orders to track.'} onBrowse={()=>onNavigate('Browse products')}/>}</section>}

    {section === 'Profile' && <div className="space-y-5"><header><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">ACCOUNT</p><h1 className="display mt-1 text-3xl font-extrabold">Settings</h1><p className="mt-2 text-sm text-slate-500">Manage your customer profile and account security.</p></header><section className={card}><h2 className="display text-lg font-bold">Customer Profile</h2><form onSubmit={saveProfile} className="mt-4 space-y-4"><ProfileFields profile={profile} onChange={(key,value)=>setProfile(current=>({...current,[key]:value}))} disabled={savingProfile}/><button disabled={savingProfile} className="rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{savingProfile?'Saving…':'Save Profile'}</button></form></section><section className={card}><h2 className="display text-lg font-bold">Change Password</h2><p className="mt-1 text-xs text-slate-500">Verify your current password before choosing a new one. Passwords are never displayed or returned.</p><form onSubmit={changePassword} className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2"><label className="block min-w-0 text-xs font-semibold sm:col-span-2">Current Password<input required type="password" autoComplete="current-password" value={password.currentPassword} onChange={event=>setPassword({...password,currentPassword:event.target.value})} disabled={savingPassword} className="mt-1 block w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"/></label><label className="block min-w-0 text-xs font-semibold">New Password<input required type="password" minLength="12" maxLength="128" autoComplete="new-password" value={password.newPassword} onChange={event=>setPassword({...password,newPassword:event.target.value})} disabled={savingPassword} className="mt-1 block w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"/></label><label className="block min-w-0 text-xs font-semibold">Confirm New Password<input required type="password" minLength="12" maxLength="128" autoComplete="new-password" value={password.confirmPassword} onChange={event=>setPassword({...password,confirmPassword:event.target.value})} disabled={savingPassword} className="mt-1 block w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"/></label><p className="text-[11px] text-slate-500 sm:col-span-2">Password must be at least 12 characters and include an uppercase letter, lowercase letter, number, and symbol.</p><button disabled={savingPassword} className="w-fit rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 disabled:opacity-60">{savingPassword?'Updating…':'Update Password'}</button></form></section></div>}

    {section === 'Wishlist' && (wishlist.length ? <section><div className="mb-4"><p className="text-xs font-semibold uppercase tracking-widest text-rose-500">SAVED FOR LATER</p><h1 className="display mt-1 text-3xl font-extrabold">Your wishlist</h1></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{wishlist.map((product,index)=><article key={product._id} className="group overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-lg"><button onClick={()=>product.isActive&&openDetail(product)} disabled={!product.isActive} className="block h-48 w-full bg-slate-50 p-4 disabled:cursor-default"><img src={product.imageUrl||fallbackImage(product,index)} onError={event=>{event.currentTarget.src=fallbackImage(product,index)}} alt={product.name} className="h-full w-full object-contain"/></button><div className="p-4"><p className="text-[10px] font-semibold uppercase text-indigo-600">{product.category?.name||'Product'}</p><b className="mt-1 block text-sm">{product.name}</b><p className="mt-2 font-bold">{money(product.price)}</p><p className={`mt-1 text-xs ${product.isActive&&product.stock>0?'text-emerald-700':'text-amber-700'}`}>{product.isActive&&product.stock>0?`${product.stock} in stock`:'Currently unavailable'}</p><div className="mt-4 flex gap-2"><button disabled={!product.isActive||!product.stock} onClick={()=>add(product)} className="flex-1 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Add to Cart</button><button onClick={()=>toggleWishlist(product)} aria-label={`Remove ${product.name} from wishlist`} className="grid h-9 w-10 place-items-center rounded-lg border text-rose-600 transition hover:bg-rose-50"><Heart size={16} fill="currentColor"/></button></div></div></article>)}</div></section> : <EmptyState message="Your wishlist is empty." onBrowse={()=>onNavigate('Browse products')}/>)}
    </>}

    {detail?.product && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" onClick={()=>setDetail(null)}><section onClick={event=>event.stopPropagation()} className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6"><button onClick={()=>setDetail(null)} className="float-right text-sm text-slate-500">Close</button><img src={detail.product.imageUrl||fallbackImage(detail.product)} onError={event=>{event.currentTarget.src=fallbackImage(detail.product)}} alt={detail.product.name} className="mb-5 h-72 w-full rounded-xl bg-slate-50 object-contain p-4"/><p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{detail.product.category?.name}</p><div className="mt-1 flex items-center justify-between gap-3"><h2 className="display text-2xl font-bold">{detail.product.name}</h2><button onClick={()=>toggleWishlist(detail.product)} aria-label={wishlistedIds.has(String(detail.product._id))?'Remove from wishlist':'Add to wishlist'} aria-pressed={wishlistedIds.has(String(detail.product._id))} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition hover:scale-105 ${wishlistedIds.has(String(detail.product._id))?'border-rose-200 bg-rose-50 text-rose-600':'text-slate-500 hover:text-rose-600'}`}><Heart size={18} fill={wishlistedIds.has(String(detail.product._id))?'currentColor':'none'}/></button></div><p className="mt-3 text-sm leading-relaxed text-slate-600">{detail.product.description}</p><p className="mt-3 text-xl font-bold">{money(detail.product.price)}</p><p className="mt-1 text-xs text-slate-500">{detail.product.stock} available</p><button disabled={!detail.product.stock} onClick={()=>add(detail.product)} className="mt-4 rounded-lg bg-brand px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">Add to cart</button><h3 className="display mt-7 font-bold">Customer reviews</h3>{detail.reviews.map(row=><div key={row._id} className="border-t py-3"><div className="flex items-center gap-2"><div className="flex gap-1 text-amber-500">{Array.from({length:row.rating},(_,index)=><Star key={index} size={12} fill="currentColor"/>)}</div>{row.verifiedPurchase&&<span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">Verified Purchase</span>}</div><b className="mt-1 block text-sm">{row.title}</b><p className="text-xs text-slate-600">{row.comment}</p><small className="text-slate-400">{row.customer?.name}</small></div>)}{!detail.reviews.length&&<p className="mt-2 text-xs text-slate-500">No reviews yet.</p>}{detail.reviewEligibility?.alreadyReviewed?<p className="mt-4 border-t pt-4 text-sm text-slate-600">You’ve already reviewed this product.</p>:detail.reviewEligibility?.eligible?<div className="mt-4 border-t pt-4">{!reviewFormOpen?<button onClick={()=>setReviewFormOpen(true)} className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white">Write a Review</button>:<form onSubmit={submitReview} className="space-y-2"><h4 className="text-sm font-bold">Write a Review · Verified Purchase</h4><select value={review.rating} onChange={event=>setReview({...review,rating:Number(event.target.value)})} className="field">{[5,4,3,2,1].map(value=><option key={value} value={value}>{value} stars</option>)}</select><input required maxLength="120" value={review.title} onChange={event=>setReview({...review,title:event.target.value})} placeholder="Review title" className="field"/><textarea required maxLength="1500" value={review.comment} onChange={event=>setReview({...review,comment:event.target.value})} placeholder="Share your experience" className="field"/><button className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white">Submit review</button></form>}</div>:<p className="mt-4 border-t pt-4 text-xs text-slate-500">You can review this product after it has been delivered.</p>}</section></div>}
  </div>
}

function EmptyState({ message, onBrowse }) {
  return <section className={`${card} py-12 text-center`}><ShoppingCart size={32} className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-semibold text-slate-600">{message}</p><p className="mt-1 text-xs text-slate-400">Find something useful in our curated collection.</p><button onClick={onBrowse} className="mt-4 rounded-lg bg-brand px-4 py-2.5 text-xs font-semibold text-white">Browse products</button></section>
}
