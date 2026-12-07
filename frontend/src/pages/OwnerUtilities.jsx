import { useState } from 'react'
import { apiRequest } from '../services/api'
import ProfileFields from '../components/ProfileFields'

const panel = 'rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card sm:p-6'
const field = 'field'

export function OwnerSettings({ user, onUserUpdate }) {
  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' })
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function saveProfile(event) {
    event.preventDefault()
    setBusy('profile'); setError(''); setSuccess('')
    try {
      const result = await apiRequest('/api/owner/profile', { method: 'PATCH', body: profile })
      setProfile(result.user); onUserUpdate?.(result.user); setSuccess('Your profile was updated.')
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy('') }
  }

  async function changePassword(event) {
    event.preventDefault()
    setError(''); setSuccess('')
    if (password.newPassword !== password.confirmPassword) return setError('The new passwords do not match.')
    setBusy('password')
    try {
      const result = await apiRequest('/api/owner/password', { method: 'PATCH', body: { currentPassword: password.currentPassword, newPassword: password.newPassword } })
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' }); setSuccess(result.message)
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy('') }
  }

  return <div className="mx-auto max-w-4xl space-y-5 p-5 sm:p-8"><header><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">ACCOUNT</p><h1 className="display mt-1 text-3xl font-extrabold">Settings</h1><p className="mt-2 text-sm text-slate-500">Manage your owner profile and account security.</p></header>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
    <section className={panel}><h2 className="display text-lg font-bold">Owner profile</h2><form onSubmit={saveProfile} className="mt-4 space-y-4"><ProfileFields profile={profile} onChange={(key,value)=>setProfile(current=>({...current,[key]:value}))} disabled={busy==='profile'}/><button disabled={busy==='profile'} className="w-fit rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{busy==='profile'?'Saving…':'Save profile'}</button></form></section>
    <section className={panel}><h2 className="display text-lg font-bold">Change password</h2><p className="mt-1 text-xs text-slate-500">Use your current password to set a new one. Passwords are never displayed or returned.</p><form onSubmit={changePassword} className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold sm:col-span-2">Current password<input required type="password" autoComplete="current-password" value={password.currentPassword} onChange={event=>setPassword({...password,currentPassword:event.target.value})} className={`${field} mt-1`}/></label><label className="text-xs font-semibold">New password<input required type="password" minLength="12" maxLength="128" autoComplete="new-password" value={password.newPassword} onChange={event=>setPassword({...password,newPassword:event.target.value})} className={`${field} mt-1`}/></label><label className="text-xs font-semibold">Confirm new password<input required type="password" minLength="12" maxLength="128" autoComplete="new-password" value={password.confirmPassword} onChange={event=>setPassword({...password,confirmPassword:event.target.value})} className={`${field} mt-1`}/></label><p className="text-[11px] text-slate-500 sm:col-span-2">At least 12 characters with lowercase, uppercase, number, and symbol.</p><button disabled={busy==='password'} className="w-fit rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 disabled:opacity-60">{busy==='password'?'Updating…':'Update password'}</button></form></section>
  </div>
}

export function OwnerHelp() {
  const [form, setForm] = useState({ subject: '', topic: 'Products', message: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setReference('')
    try {
      const result = await apiRequest('/api/owner/support', { method: 'POST', body: form })
      setReference(result.ticket.id); setForm({ subject: '', topic: 'Products', message: '' })
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }

  return <div className="mx-auto max-w-4xl space-y-5 p-5 sm:p-8"><header><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">SUPPORT</p><h1 className="display mt-1 text-3xl font-extrabold">Get Help</h1><p className="mt-2 text-sm text-slate-500">Quick guides for common store tasks and a support request form.</p></header>
    <section className={`${panel} space-y-4`}><details open className="group"><summary className="cursor-pointer font-semibold">Add and manage products</summary><p className="mt-2 text-sm leading-relaxed text-slate-600">Open Products and choose Add product. Enter a unique SKU, product details, category, INR price, stock quantity, and an HTTPS product image URL. Save to publish in-stock products to the customer catalogue. Use Edit to update details or Archive to remove a product from sale while preserving order history.</p></details><details className="group border-t pt-4"><summary className="cursor-pointer font-semibold">Manage orders</summary><p className="mt-2 text-sm leading-relaxed text-slate-600">Open Orders to see customer purchases. Use the status selector on an order to move it through pending, processing, shipped, delivered, or cancelled. Mark an order Delivered only after fulfillment; customers can then leave verified product reviews.</p></details><details className="group border-t pt-4"><summary className="cursor-pointer font-semibold">Review customer feedback</summary><p className="mt-2 text-sm leading-relaxed text-slate-600">Open Reviews to read published feedback. A Verified Purchase badge means the customer has a delivered order containing that product.</p></details><details className="group border-t pt-4"><summary className="cursor-pointer font-semibold">Dashboard and analytics</summary><p className="mt-2 text-sm leading-relaxed text-slate-600">Dashboard shows current store totals. Analytics and Reports summarize recorded orders and payments. Use the search field in the top bar to find live products, orders, and customers.</p></details></section>
    <section className={panel}><h2 className="display text-lg font-bold">Contact support</h2><p className="mt-1 text-xs text-slate-500">Send a request to the WebMorph support queue. Your message is saved with your owner account.</p>{error&&<p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{reference&&<p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Support request submitted. Reference: {reference}</p>}<form onSubmit={submit} className="mt-4 space-y-3"><label className="block text-xs font-semibold">Subject<input required minLength="4" maxLength="120" value={form.subject} onChange={event=>setForm({...form,subject:event.target.value})} className={`${field} mt-1`}/></label><label className="block text-xs font-semibold">Topic<select value={form.topic} onChange={event=>setForm({...form,topic:event.target.value})} className={`${field} mt-1`}>{['Products','Orders','Payments','Account','Other'].map(topic=><option key={topic}>{topic}</option>)}</select></label><label className="block text-xs font-semibold">How can we help?<textarea required minLength="20" maxLength="4000" rows="5" value={form.message} onChange={event=>setForm({...form,message:event.target.value})} className={`${field} mt-1`}/></label><button disabled={busy} className="rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{busy?'Sending…':'Submit support request'}</button></form></section>
  </div>
}

export function CustomerHelp() {
  return <div className="mx-auto max-w-4xl space-y-5 p-5 sm:p-8"><header><p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">HELP CENTER</p><h1 className="display mt-1 text-3xl font-extrabold">Shopping help</h1><p className="mt-2 text-sm text-slate-500">A few quick tips for using your WebMorph account.</p></header><section className={`${panel} space-y-4`}><details open><summary className="cursor-pointer font-semibold">Find a product</summary><p className="mt-2 text-sm leading-relaxed text-slate-600">Use Browse products to search by name and filter by category. Open a product to see its description, availability, reviews, and verified-purchase review eligibility.</p></details><details className="border-t pt-4"><summary className="cursor-pointer font-semibold">Wishlist and cart</summary><p className="mt-2 text-sm leading-relaxed text-slate-600">Tap the heart to save or remove a product from your account wishlist. Add available products to your cart, adjust quantities, or remove items before checkout.</p></details><details className="border-t pt-4"><summary className="cursor-pointer font-semibold">Orders and reviews</summary><p className="mt-2 text-sm leading-relaxed text-slate-600">Your orders and tracking pages show purchases for your account only. After an order is marked Delivered, open the product to write one verified review.</p></details><p className="border-t pt-4 text-sm text-slate-600">For account changes, open Account settings from the sidebar. Sign out using the exit icon at the bottom of the menu.</p></section></div>
}
