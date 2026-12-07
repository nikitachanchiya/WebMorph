import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { apiRequest } from '../services/api'

export default function SearchBox({ role, onNavigate }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    let active = true
    const trimmed = query.trim()
    if (trimmed.length < 2) { setResults([]); setError(''); setLoading(false); return }
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        if (role === 'owner') {
          const response = await apiRequest(`/api/owner/search?q=${encodeURIComponent(trimmed)}`)
          if (active) setResults(response.results || [])
        } else {
          const response = await apiRequest(`/api/customer/catalog?search=${encodeURIComponent(trimmed)}`)
          if (active) setResults((response.products || []).slice(0, 7).map(product => ({ kind: 'Product', title: product.name, detail: `${product.category?.name || 'Product'} · ${product.sku}`, page: 'Browse products' })))
        }
        if (active) setError('')
      } catch (requestError) { if (active) { setResults([]); setError(requestError.message) } }
      finally { if (active) setLoading(false) }
    }, 220)
    return () => { active = false; clearTimeout(timer) }
  }, [query, role])

  useEffect(() => {
    const onOutside = event => { if (!rootRef.current?.contains(event.target)) setOpen(false) }
    const onEscape = event => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onEscape)
    return () => { document.removeEventListener('mousedown', onOutside); document.removeEventListener('keydown', onEscape) }
  }, [])

  function choose(result) { onNavigate(result.page); setOpen(false); setQuery('') }
  return <div ref={rootRef} className="relative w-[min(40vw,340px)] sm:w-[min(42vw,340px)]">
    <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 text-xs text-slate-400 focus-within:border-indigo-300 focus-within:bg-white sm:gap-2.5 sm:px-3"><Search size={15} className="shrink-0"/><input value={query} onFocus={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setOpen(true) }} placeholder="Search..." aria-label="Search products, customers, and orders" className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400" />{query && <button type="button" onClick={() => { setQuery(''); setResults([]); setOpen(false) }} aria-label="Clear search" className="text-slate-400 hover:text-slate-700"><X size={14} /></button>}</label>
    {open && query.trim().length >= 2 && <div className="absolute right-0 top-12 z-50 max-h-[min(70vh,420px)] w-[min(92vw,380px)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"><p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[1px] text-slate-400">Search results</p>{loading?<p className="px-3 py-4 text-xs text-slate-500">Searching…</p>:error?<p role="alert" className="px-3 py-4 text-xs text-rose-700">{error}</p>:results.length ? results.map((result, index) => <button key={`${result.kind}-${result.title}-${index}`} onClick={() => choose(result)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-indigo-50"><span className="w-16 shrink-0 rounded-md bg-slate-100 px-2 py-1 text-center text-[9px] font-bold text-slate-500">{result.kind}</span><span className="min-w-0 flex-1"><b className="block truncate text-xs text-slate-700">{result.title}</b><small className="mt-0.5 block truncate text-[10px] text-slate-400">{result.detail}</small></span></button>) : <p className="px-3 py-4 text-xs text-slate-500">No matches found.</p>}</div>}
  </div>
}
