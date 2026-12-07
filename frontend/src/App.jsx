import { useEffect, useState } from 'react'
import { LoaderCircle, Store } from 'lucide-react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import CommandBar from './components/CommandBar'
import OwnerDashboard from './pages/OwnerDashboard'
import CustomerDashboard from './pages/CustomerDashboard'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import { CustomerHelp, OwnerHelp, OwnerSettings } from './pages/OwnerUtilities'
import { useAuth } from './auth/AuthContext'
import { apiRequest } from './services/api'
import { defaultDashboardPreferences, validateDashboardPreferences } from '../../shared/dashboardPreferences.mjs'

function AuthLoading() {
  return <main className="grid min-h-screen place-items-center bg-canvas"><div className="flex items-center gap-2 text-sm font-medium text-slate-500"><LoaderCircle size={18} className="animate-spin text-indigo-600"/>Checking your session…</div></main>
}

export default function App() {
  const { user, loading, authError, logout, updateUser } = useAuth()
  const [path, setPath] = useState(window.location.pathname)
  const [active, setActive] = useState('Dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [intent, setIntent] = useState(null)
  const [commandEpoch, setCommandEpoch] = useState(0)
  const [cartState, setCartState] = useState({ customerId: null, items: [] })
  const [productCreateIntent, setProductCreateIntent] = useState(0)
  const [dashboardPreferences, setDashboardPreferences] = useState(null)
  const [dashboardPreferencesUserId, setDashboardPreferencesUserId] = useState(null)
  const role = user?.role
  useEffect(() => {
    if (!user?.id || !role) { setDashboardPreferences(null); setDashboardPreferencesUserId(null); return undefined }
    let current = true
    setDashboardPreferencesUserId(user.id)
    setDashboardPreferences(defaultDashboardPreferences(role))
    apiRequest('/api/commands/preferences').then(result => {
      if (current && result.role === role) setDashboardPreferences(validateDashboardPreferences(result.preferences, role) || defaultDashboardPreferences(role))
    }).catch(() => {})
    return () => { current = false }
  }, [user?.id, role])
  const activeDashboardPreferences = dashboardPreferencesUserId === user?.id ? dashboardPreferences : null
  const updateDashboardPreferences = value => {
    if (user?.role !== role) return
    const safe = validateDashboardPreferences(value, role)
    if (safe) { setDashboardPreferencesUserId(user.id); setDashboardPreferences(safe) }
  }
  const customerCart = cartState.customerId === user?.id ? cartState.items : []
  const updateCustomerCart = updater => setCartState(current => {
    const items = current.customerId === user?.id ? current.items : []
    return { customerId: user?.id, items: typeof updater === 'function' ? updater(items) : updater }
  })

  const navigatePath = (nextPath, replace = false) => {
    if (window.location.pathname !== nextPath) {
      if (replace) window.history.replaceState({}, '', nextPath)
      else window.history.pushState({}, '', nextPath)
    }
    setPath(nextPath)
  }

  useEffect(() => {
    const syncPath = () => setPath(window.location.pathname)
    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  useEffect(() => {
    if (loading) return
    const ownerRoute = path === '/owner' || path.startsWith('/owner/')
    const customerRoute = path === '/customer' || path.startsWith('/customer/')
    const publicRoute = path === '/login' || path === '/register'
    const homeRoute = role === 'owner' ? '/owner' : '/customer'

    if (!user && !publicRoute) navigatePath('/login', true)
    else if (user && publicRoute) navigatePath(homeRoute, true)
    else if (user?.role === 'customer' && ownerRoute) navigatePath('/customer', true)
    else if (user?.role === 'owner' && customerRoute) navigatePath('/owner', true)
    else if (user && path !== homeRoute && !ownerRoute && !customerRoute) navigatePath(homeRoute, true)
  }, [loading, user, path, role])

  useEffect(() => {
    if (role && (path === '/owner' || path === '/customer')) {
      setActive(role === 'owner' ? 'Dashboard' : 'Home')
      setIntent(null)
    }
  }, [role, path])

  if (loading) return <AuthLoading />

  if (!user) {
    if (path === '/register') return <RegisterPage onNavigate={navigatePath} onSuccess={() => navigatePath('/customer', true)} />
    return <LoginPage onNavigate={navigatePath} onSuccess={authenticatedUser => navigatePath(authenticatedUser.role === 'owner' ? '/owner' : '/customer', true)} notice={authError} />
  }

  const validPages = role === 'owner'
    ? ['Dashboard', 'Analytics', 'Reports', 'Products', 'Inventory', 'Orders', 'Customers', 'Payments', 'Reviews', 'Settings', 'Help']
    : ['Home', 'Browse products', 'Wishlist', 'Cart', 'Checkout', 'Order confirmation', 'My orders', 'Order tracking', 'Profile', 'Help']
  const navigate = (label, options = {}) => {
    if (validPages.includes(label)) {
      apiRequest('/api/commands/reset', { method: 'POST' }).catch(() => {})
      setCommandEpoch(current => current + 1)
      setActive(label)
      setIntent(null)
      setProductCreateIntent(label === 'Products' && options.openCreate ? current => current + 1 : 0)
    }
  }
  const homePage = role === 'owner' ? 'Dashboard' : 'Home'
  const onCommand = detected => {
    setIntent(detected)
    setActive(detected.navigation.target)
  }
  const clearCommand = () => { apiRequest('/api/commands/reset', { method: 'POST' }).catch(() => {}); setCommandEpoch(current => current + 1); setIntent(null); setActive(homePage) }
  const startCommand = () => { setIntent(null); setActive(homePage) }
  const content = role === 'owner'
    ? <OwnerDashboard key={active} section={active} onNavigate={navigate} intent={intent} onClearCommand={clearCommand} openProductForm={productCreateIntent > 0} user={user} onUserUpdate={updateUser} dashboardPreferences={activeDashboardPreferences} onDashboardPreferencesChange={updateDashboardPreferences} />
      : active === 'Help' ? <CustomerHelp />
    : <CustomerDashboard key={user.id} section={active} user={user} cart={customerCart} setCart={updateCustomerCart} onUserUpdate={updateUser} onNavigate={navigate} onClearCommand={clearCommand} intent={intent} dashboardPreferences={activeDashboardPreferences} onDashboardPreferencesChange={updateDashboardPreferences} />

  const handleLogout = async () => {
    try { await logout() } catch { /* Server logout still clears local auth state. */ }
    setCommandEpoch(current => current + 1)
    setActive('Dashboard')
    setIntent(null)
    setCartState({ customerId: null, items: [] })
    navigatePath('/login', true)
  }

  return <div className="min-h-screen bg-canvas"><Sidebar role={role} user={user} active={active} onNavigate={navigate} onLogout={handleLogout} />{mobileOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)}><div className="relative h-full w-[260px] overflow-y-auto bg-[#111a31]" onClick={event => event.stopPropagation()}><button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="absolute right-3 top-5 z-50 grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white">×</button><Sidebar role={role} user={user} active={active} onNavigate={label => { navigate(label); setMobileOpen(false) }} onLogout={handleLogout} mobile /></div></div>}<main className="min-h-screen lg:pl-[248px]"><Topbar role={role} title={active} onMenu={() => setMobileOpen(true)} onNavigate={navigate} /><CommandBar role={role} section={active} intent={intent} commandEpoch={commandEpoch} onCommand={onCommand} onStart={startCommand} onReset={clearCommand} onPreferenceUpdate={updateDashboardPreferences} /><div className="flex justify-end px-5 pt-4 sm:px-8"><span className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600">Signed in as {role === 'owner' ? 'Business Owner' : 'Customer'}</span></div>{content}<footer className="flex items-center justify-between border-t border-slate-200/60 px-6 py-4 text-[10px] text-slate-400 sm:px-8"><span>© 2026 WebMorph, Inc.</span><span className="flex items-center gap-1"><Store size={12} />Built for smarter business</span></footer></main></div>
}
