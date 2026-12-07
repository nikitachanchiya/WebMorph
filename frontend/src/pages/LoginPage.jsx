import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import Brand from '../components/Brand'
import GoogleSignIn from '../components/GoogleSignIn'
import { useAuth } from '../auth/AuthContext'

export default function LoginPage({ onNavigate, onSuccess, notice = '' }) {
  const { login, googleLogin, authError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
    setLoading(true)
    try { onSuccess(await login({ email, password })) }
    catch (requestError) { setError(requestError.message) }
    finally { setLoading(false) }
  }

  return <main className="grid min-h-screen place-items-center bg-canvas px-5 py-10"><div className="w-full max-w-[430px]"><div className="mb-8 flex justify-center"><Brand /></div><section className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-card sm:p-9"><div className="mb-7 text-center"><span className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><LockKeyhole size={19}/></span><h1 className="display text-2xl font-extrabold tracking-[-.8px]">Welcome back</h1><p className="mt-2 text-sm text-slate-500">Sign in to continue to your WebMorph workspace.</p></div>
      {(notice || authError || error) && <p role="alert" className={`mb-4 rounded-xl px-3.5 py-3 text-xs ${error || authError ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{error || authError || notice}</p>}
      <form onSubmit={submit} className="space-y-4"><label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Email address</span><input type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"/></label><label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Password</span><span className="relative block"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" required maxLength={128} value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 pr-11 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(current => !current)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label><button type="submit" disabled={loading} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-600 disabled:cursor-wait disabled:opacity-70">{loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"/>Signing in…</> : <>Sign in <ArrowRight size={16}/></>}</button></form>
      <div className="my-5 flex items-center gap-3 text-[10px] font-semibold tracking-widest text-slate-400"><span className="h-px flex-1 bg-slate-200"/>OR<span className="h-px flex-1 bg-slate-200"/></div>
      <GoogleSignIn onCredential={googleCredential} onError={setError} disabled={loading}/>
      <p className="mt-6 text-center text-xs text-slate-500">New to WebMorph? <button onClick={() => onNavigate('/register')} className="font-semibold text-indigo-600 hover:text-indigo-800">Create a customer account</button></p>
    </section><p className="mt-5 text-center text-[10px] text-slate-400">Secure access for business owners and customers</p></div></main>
}
