import { BarChart3, Box, ChevronDown, CircleHelp, ClipboardList, ContactRound, CreditCard, Heart, LayoutDashboard, LogOut, MessageSquare, PackageSearch, Settings2, ShoppingBag, ShoppingCart, Sparkles, Store, Users } from 'lucide-react'
import Brand from './Brand'

const ownerNav = [
  { label: 'OVERVIEW', items: [['Dashboard', LayoutDashboard], ['Analytics', BarChart3], ['Reports', ClipboardList]] },
  { label: 'MANAGE', items: [['Products', Box], ['Inventory', PackageSearch], ['Orders', ShoppingBag], ['Customers', Users], ['Payments', CreditCard], ['Reviews', MessageSquare]] },
]
const customerNav = [
  { label: 'SHOP', items: [['Home', LayoutDashboard], ['Browse products', Store], ['Wishlist', Heart], ['Cart', ShoppingCart], ['Checkout', CreditCard]] },
  { label: 'YOUR ACCOUNT', items: [['My orders', ShoppingBag], ['Order tracking', PackageSearch], ['Profile', ContactRound]] },
]

export default function Sidebar({ role, user, active, onNavigate, onLogout, mobile = false }) {
  const groups = role === 'owner' ? ownerNav : customerNav
  const initials = user?.name?.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase() || 'WM'
  return <aside className={`fixed inset-y-0 left-0 z-20 w-[248px] flex-col bg-[#111a31] px-4 text-white ${mobile ? 'flex' : 'hidden lg:flex'}`}>
    <div className="flex h-[76px] items-center px-3"><Brand light /></div>
    <button type="button" onClick={() => onNavigate(role === 'owner' ? 'Settings' : 'Profile')} className="mb-7 flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[.055] p-3 text-left transition hover:bg-white/[.09]">
      <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-orange-200 to-orange-400 text-xs font-bold text-[#412a1e]">{initials}</div>
      <span className="min-w-0 flex-1"><b className="block truncate text-[13px] font-semibold">{role === 'owner' ? user?.businessName || user?.name : user?.name}</b><small className="text-[11px] text-slate-400">{role === 'owner' ? 'Business workspace' : 'Customer account'}</small></span><ChevronDown size={15} className="text-slate-400" />
    </button>
    <div className="flex-1 space-y-7">{groups.map(group => <div key={group.label}><p className="mb-2.5 px-3 text-[10px] font-bold tracking-[1.3px] text-slate-500">{group.label}</p><nav className="space-y-1">{group.items.map(([label, Icon]) => <button key={label} onClick={() => onNavigate(label)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-[10px] text-[13px] font-medium transition ${active === label ? 'bg-[#283658] text-white shadow-inner' : 'text-slate-400 hover:bg-white/[.06] hover:text-white'}`}><Icon size={17} strokeWidth={1.8} />{label}</button>)}</nav></div>)}</div>
    <button onClick={() => { document.getElementById('command-input')?.focus(); if (mobile) onNavigate(role === 'owner' ? 'Dashboard' : 'Home') }} className="mb-4 w-full rounded-xl border border-white/10 bg-gradient-to-br from-indigo-500/15 to-blue-500/5 p-3.5 text-left transition hover:bg-white/[.08]"><span className="mb-2 flex items-center gap-2 text-indigo-200"><Sparkles size={15} /><span className="text-xs font-semibold">Morph your workflow</span></span><span className="mb-3 block text-[11px] leading-relaxed text-slate-400">Ask WebMorph to bring the right insights into focus.</span><span className="text-[10px] font-semibold text-indigo-300">Open command bar <span aria-hidden="true">↗</span></span></button>
    <div className="border-t border-white/10 py-3"><button type="button" onClick={() => onNavigate(role === 'owner' ? 'Settings' : 'Profile')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] text-slate-400 transition hover:bg-white/[.06] hover:text-white"><Settings2 size={17} />{role === 'owner' ? 'Settings' : 'Account settings'}</button><button type="button" onClick={() => onNavigate('Help')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] text-slate-400 transition hover:bg-white/[.06] hover:text-white"><CircleHelp size={17} />Get Help</button><div className="mt-2 flex items-center gap-3 border-t border-white/10 px-3 pt-3"><div className="grid h-8 w-8 place-items-center rounded-full bg-indigo-400/20 text-[10px] font-bold text-indigo-200">{initials}</div><span className="min-w-0 flex-1"><b className="block truncate text-xs font-medium">{user?.name}</b><small className="block truncate text-[10px] text-slate-500">{user?.email}</small></span><button type="button" onClick={onLogout} aria-label="Sign out" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white/[.08] hover:text-white"><LogOut size={15} /></button></div></div>
  </aside>
}
