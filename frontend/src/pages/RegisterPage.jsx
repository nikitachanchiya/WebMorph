import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, UserRoundPlus } from 'lucide-react'
import Brand from '../components/Brand'
import GoogleSignIn from '../components/GoogleSignIn'
import { useAuth } from '../auth/AuthContext'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/

export default function RegisterPage({ onNavigate, onSuccess }) {
  const { register, googleLogin } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const googleCredential = async credential => {
    setError('')
    setLoading(true)
    try { onSuccess(await googleLogin(credential)) }
    catch (requestError) { setError(requestError.message) }
    finally { setLoading(false) }
  }

  const submit = async event => {
    event.preventDefault()
    setError('')
    if (!emailPattern.test(email.trim())) return setError('Enter a valid email address.')
    if (!passwordPattern.test(password)) return setError('Use 12–128 characters with lowercase, uppercase, a number, and a symbol.')
    if (password !== confirmPassword) return setError('Passwords do not match.')
    setLoading(true)
    try { onSuccess(await register({ name, email, password })) }
    catch (requestError) { setError(requestError.message) }
    finally { setLoading(false) }
  }

  return <main className="grid min-h-screen place-items-center bg-canvas px-5 py-10"><div className="w-full max-w-[460px]"><div className="mb-7 flex justify-center"><Brand /></div><section className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-card sm:p-9"><div className="mb-6 text-center"><span className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><UserRoundPlus size={19}/></span><h1 className="display text-2xl font-extrabold tracking-[-.8px]">Create your account</h1><p className="mt-2 text-sm text-slate-500">Join WebMorph to browse products and manage your orders.</p></div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-3.5 py-3 text-xs text-rose-700">{error}</p>}
      <form onSubmit={submit} className="space-y-3.5"><label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Full name</span><input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Your name" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"/></label><label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Email address</span><input type="email" required maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"/></label><label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Password</span><span className="relative block"><input type={showPassword ? 'text' : 'password'} required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Create a strong password" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 pr-11 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(current => !current)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span><small className="mt-1.5 block text-[10px] text-slate-400">At least 12 characters with uppercase, lowercase, number, and symbol.</small></label><label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Confirm password</span><input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"/></label><button type="submit" disabled={loading} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-600 disabled:cursor-wait disabled:opacity-70">{loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"/>Creating account…</> : <>Create customer account <ArrowRight size={16}/></>}</button></form>
      <div className="my-5 flex items-center gap-3 text-[10px] font-semibold tracking-widest text-slate-400"><span className="h-px flex-1 bg-slate-200"/>OR<span className="h-px flex-1 bg-slate-200"/></div>
      <GoogleSignIn onCredential={googleCredential} onError={setError} disabled={loading}/>
      <p className="mt-5 text-center text-xs text-slate-500">Already have an account? <button onClick={() => onNavigate('/login')} className="font-semibold text-indigo-600 hover:text-indigo-800">Sign in</button></p>
    </section></div></main>
}
