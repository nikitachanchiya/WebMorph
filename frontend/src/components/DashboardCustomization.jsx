import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, RotateCcw, Settings2 } from 'lucide-react'
import { dashboardWidgets, defaultDashboardPreferences, validateDashboardPreferences } from '../../../shared/dashboardPreferences.mjs'
import { apiRequest } from '../services/api'

export default function DashboardCustomization({ role, preferences, onChange }) {
  const defaults = useMemo(() => defaultDashboardPreferences(role), [role])
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const valid = validateDashboardPreferences(preferences, role)
  const current = valid || defaults
  const widgets = dashboardWidgets[role] || []

  function update(next) { onChange(validateDashboardPreferences(next, role) || next) }
  function shift(key, delta) {
    const order = [...current.widgetOrder]
    const index = order.indexOf(key)
    const target = index + delta
    if (target < 0 || target >= order.length) return
    ;[order[index], order[target]] = [order[target], order[index]]
    update({ ...current, widgetOrder: order })
  }
  function toggle(key) {
    const visible = new Set(current.visibleWidgets)
    visible.has(key) ? visible.delete(key) : visible.add(key)
    update({ ...current, visibleWidgets: widgets.map(widget => widget.key).filter(widgetKey => visible.has(widgetKey)) })
  }
  async function save(restoreDefaults = false) {
    if (saving) return
    setSaving(true); setError(''); setMessage('')
    try {
      const result = await apiRequest('/api/commands/preferences', {
        method: 'PUT',
        body: restoreDefaults ? { restoreDefaults: true } : current,
      })
      onChange(result.preferences)
      setMessage(restoreDefaults ? 'Default dashboard restored.' : 'Dashboard preferences saved.')
    } catch (requestError) { setError(requestError.message) }
    finally { setSaving(false) }
  }

  return <section className="rounded-2xl border border-slate-200/70 bg-white shadow-card">
    <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)} className="flex w-full items-center justify-between gap-3 p-4 text-left">
      <span className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Settings2 size={16} className="text-indigo-600"/>Customize dashboard</span>
      {open ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
    </button>
    {open && <div className="border-t border-slate-100 p-4">
      <p className="mb-3 text-xs text-slate-500">Choose which sections appear and arrange their order. Your choices are saved to this account.</p>
      <ol className="space-y-2">
        {current.widgetOrder.map((key, index) => {
          const widget = widgets.find(item => item.key === key)
          if (!widget) return null
          const checked = current.visibleWidgets.includes(key)
          return <li key={key} className="flex items-center gap-2 rounded-xl border border-slate-100 px-3 py-2">
            <input type="checkbox" checked={checked} onChange={() => toggle(key)} aria-label={`Show ${widget.label}`} className="h-4 w-4 accent-indigo-600"/>
            <span className={`min-w-0 flex-1 text-xs ${checked ? 'text-slate-700' : 'text-slate-400'}`}>{widget.label}</span>
            <button type="button" disabled={index === 0} onClick={() => shift(key, -1)} aria-label={`Move ${widget.label} up`} className="rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronUp size={15}/></button>
            <button type="button" disabled={index === current.widgetOrder.length - 1} onClick={() => shift(key, 1)} aria-label={`Move ${widget.label} down`} className="rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronDown size={15}/></button>
          </li>
        })}
      </ol>
      {error && <p role="alert" className="mt-3 text-xs text-rose-700">{error}</p>}
      {message && <p role="status" className="mt-3 text-xs text-emerald-700">{message}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={saving} onClick={() => save(false)} className="rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save layout'}</button>
        <button type="button" disabled={saving} onClick={() => save(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"><RotateCcw size={13}/>Restore defaults</button>
      </div>
    </div>}
  </section>
}
