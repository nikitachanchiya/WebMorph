import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

export default function StatCard({ label, value, change, note, icon: Icon, tone = 'indigo' }) {
  const tones = { indigo: 'bg-indigo-50 text-indigo-600', teal: 'bg-teal-50 text-teal-600', amber: 'bg-amber-50 text-amber-600', rose: 'bg-rose-50 text-rose-600' }
  const hasChange = Number.isFinite(change)
  return <article className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-start justify-between"><div><p className="text-[12px] font-medium text-slate-500">{label}</p><h3 className="display mt-2 text-[25px] font-bold tracking-[-1px] text-ink">{value}</h3></div><span className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}><Icon size={18} /></span></div><div className="mt-4 flex items-center gap-1.5 text-[11px]">{hasChange&&<span className={`inline-flex items-center gap-0.5 font-bold ${change >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(change)}%</span>}<span className="text-slate-400">{note}</span></div></article>
}
