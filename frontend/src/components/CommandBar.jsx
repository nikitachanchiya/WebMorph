import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronUp, Command, RotateCcw, Sparkles, X } from 'lucide-react'
import { detectCommand } from '../engine/commandEngine'
import { normalizeCommandResponse } from '../engine/commandResponse'
import { getIntentSuggestions } from '../engine/intentSuggestions'
import { apiRequest } from '../services/api'

export default function CommandBar({ role, section, onCommand, onReset, onStart, onPreferenceUpdate, commandEpoch, intent }) {
  const [value, setValue] = useState('')
  const [message, setMessage] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [suggestionsExpanded, setSuggestionsExpanded] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const inputRef = useRef(null)
  const requestSequence = useRef(0)
  const lastCommandEpoch = useRef(commandEpoch)
  useEffect(() => {
    if (lastCommandEpoch.current !== commandEpoch) {
      lastCommandEpoch.current = commandEpoch
      requestSequence.current += 1
      setSubmitting(false)
    }
  }, [commandEpoch])
  const submit = async command => {
    if (submitting) return
    const sequence = ++requestSequence.current
    setSubmitting(true)
    setMessage('')
    setSuggestions([])
    onStart?.()
    try {
      const response = await apiRequest('/api/commands', { method: 'POST', body: { command } })
      if (sequence !== requestSequence.current) return
      if (response?.reset === true) { setValue(command); onReset(); return }
      if (response?.preferenceUpdate?.preferences) {
        onPreferenceUpdate?.(response.preferenceUpdate.preferences)
        setValue(command)
        setMessage(response.preferenceUpdate.message || 'Dashboard preferences saved.')
        return
      }
      const result = normalizeCommandResponse(response, role)
      if (!result) {
        setValue(command)
        setMessage('The command returned an unsupported dashboard view. Please try a suggested command.')
        return
      }
      setValue(command)
      onCommand(result)
    } catch (error) {
      if (sequence !== requestSequence.current) return
      // Keep the original deterministic UI behavior available while offline.
      // This local fallback returns no data and never replaces backend auth.
      const detected = !error.status ? detectCommand(command, role) : null
      if (detected) {
        setValue(command)
        setMessage('Live results are unavailable. Showing the matched view without database data.')
        const result = normalizeCommandResponse({
          intent: { id: detected.id, label: detected.label, description: detected.explanation, explanation: detected.explanation },
          navigation: { target: detected.navigation, sections: detected.sections },
          ui: { focus: detected.sections, filters: {} },
          data: {},
          fallback: true,
        }, role)
        if (result) onCommand(result)
        else setMessage(role === 'customer' ? 'For customer view, try one of the suggested commands.' : 'I could not match that. Try one of the example commands.')
      } else {
        setMessage(error.payload?.clarification?.message || error.message)
        setSuggestions(error.payload?.clarification?.options || error.payload?.suggestions || [])
      }
    } finally { if (sequence === requestSequence.current) setSubmitting(false) }
  }
  useEffect(() => {
    const onKeyDown = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); inputRef.current?.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
  const reset = () => { requestSequence.current += 1; setSubmitting(false); setValue(''); setMessage(''); setSuggestions([]); onReset() }

  return <section className="mx-auto max-w-[1440px] px-5 pt-5 sm:px-8">
    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-white via-white to-indigo-50/70 p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-2 sm:gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Sparkles size={18} /></span><div className="min-w-0 flex-1"><p className="text-xs font-bold text-slate-700">Morph your workspace</p><p className="mt-0.5 hidden text-[10px] text-slate-400 sm:block">Ask in plain language to bring the right information into focus.</p></div>{intent && <button onClick={reset} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"><RotateCcw size={13} /> Reset view</button>}<button type="button" onClick={() => setSuggestionsExpanded(value => !value)} aria-label={suggestionsExpanded ? 'Hide suggestions' : 'Show suggestions'} aria-expanded={suggestionsExpanded} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"><span className="hidden sm:inline">{suggestionsExpanded ? 'Hide suggestions' : 'Show suggestions'}</span>{suggestionsExpanded ? <ChevronUp size={13}/> : <ChevronDown size={13}/>}</button></div>
      <form onSubmit={event => { event.preventDefault(); if (value.trim()) submit(value) }} className="mt-3 flex gap-2"><div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100"><Command size={15} className="shrink-0 text-indigo-500"/><input ref={inputRef} id="command-input" value={value} onChange={event => { setValue(event.target.value); setMessage(''); setSuggestions([]) }} placeholder={role === 'owner' ? 'Try “Show today’s sales” or “Find products with low stock”' : 'Try “Show my recent orders”'} aria-label="WebMorph command" className="h-11 min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"/><button type="button" onClick={() => { setValue(''); setMessage(''); setSuggestions([]); inputRef.current?.focus() }} aria-label="Clear command input" className="text-slate-400 hover:text-slate-700"><X size={15}/></button></div><button type="submit" disabled={submitting} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-600 disabled:cursor-wait disabled:opacity-60" aria-label="Run command">{submitting ? <span className="text-xs">…</span> : <ArrowRight size={17}/>}</button></form>
      {suggestionsExpanded && <div className="mt-3 border-t border-slate-100 pt-3"><p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Suggested commands · {section || (role === 'owner' ? 'Dashboard' : 'Home')}</p><div className="flex flex-wrap gap-1.5">{getIntentSuggestions(role, section).map(suggestion => <button key={suggestion.id} type="button" onClick={() => submit(suggestion.command)} disabled={submitting} className="rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-wait disabled:opacity-50">{suggestion.label}</button>)}</div></div>}
      {message && <p role="status" className="mt-2 text-xs font-medium text-amber-700">{message}</p>}
      {!!suggestions.length && <div className="mt-2 flex flex-wrap gap-1.5">{suggestions.map(option=><button type="button" key={`${option.label}-${option.command}`} onClick={()=>submit(option.command)} disabled={submitting} className="rounded-full border border-indigo-100 bg-white px-2.5 py-1.5 text-[10px] font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">{option.label}</button>)}</div>}
      {intent && <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-indigo-50/80 px-3 py-2.5"><span className="rounded-full bg-indigo-600 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-white">{intent.intent.label}</span><p className="flex-1 text-[11px] leading-relaxed text-indigo-900">{intent.intent.description}</p><button onClick={reset} aria-label="Reset dashboard view" className="text-indigo-500 hover:text-indigo-800 sm:hidden"><RotateCcw size={14}/></button></div>}
    </div>
  </section>
}
