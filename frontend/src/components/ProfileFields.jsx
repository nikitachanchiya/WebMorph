export default function ProfileFields({ profile, onChange, disabled = false }) {
  return <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
    <label className="block min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <span className="block text-[11px] font-medium tracking-wide text-slate-500">Name</span>
      <input required minLength="2" maxLength="100" autoComplete="name" value={profile.name} onChange={event => onChange('name', event.target.value)} disabled={disabled} className="mt-2 block w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100" />
    </label>
    <label className="block min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <span className="block text-[11px] font-medium tracking-wide text-slate-500">Email</span>
      <input required type="email" maxLength="254" autoComplete="email" value={profile.email} onChange={event => onChange('email', event.target.value)} disabled={disabled} className="mt-2 block w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100" />
    </label>
  </div>
}
