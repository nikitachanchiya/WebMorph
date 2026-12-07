import { ChevronRight, Menu } from 'lucide-react'
import SearchBox from './SearchBox'

export default function Topbar({ role, title, onMenu, onNavigate }) {
  return <header className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b border-slate-200/70 bg-white/90 px-5 backdrop-blur-xl sm:px-8">
    <div className="flex items-center gap-3"><button className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden" onClick={onMenu}><Menu size={20} /></button><div className="flex items-center gap-2 text-xs text-slate-400"><span className="hidden sm:inline">{role === 'owner' ? 'Business' : 'Customer'}</span><ChevronRight size={13} className="hidden sm:inline" /><span className="font-semibold text-ink">{title}</span></div></div>
    <div className="flex items-center gap-2 sm:gap-4"><SearchBox role={role} onNavigate={onNavigate} /><div className="hidden h-8 w-px bg-slate-200 sm:block" /><span className="hidden items-center gap-2 rounded-lg bg-indigo-50 px-2.5 py-2 text-[11px] font-bold text-indigo-600 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />{role === 'owner' ? 'OWNER VIEW' : 'CUSTOMER VIEW'}</span></div>
  </header>
}
