import { Shapes } from 'lucide-react'

export default function Brand({ light = false }) {
  return <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-400 to-blue-600 text-white shadow-lg shadow-indigo-500/25"><Shapes size={18} strokeWidth={2.2} /></span><span className={`display text-[18px] font-extrabold tracking-[-.7px] ${light ? 'text-white' : 'text-ink'}`}>webmorph<span className="text-brand">.</span></span></div>
}
