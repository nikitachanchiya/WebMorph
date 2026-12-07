import { ArrowUpRight, Box, ClipboardList, PackageSearch, Users } from 'lucide-react'

function DataTable({ title, description, headers, rows }) {
  return <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card"><div className="border-b border-slate-100 px-5 py-4 sm:px-6"><h2 className="display text-[15px] font-bold">{title}</h2><p className="mt-1 text-xs text-slate-400">{description}</p></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead><tr className="bg-slate-50/70 text-[10px] font-bold uppercase tracking-[.8px] text-slate-400">{headers.map(label => <th key={label} className="px-5 py-3 sm:px-6">{label}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={row.key ?? i} className="border-t border-slate-100/80 text-xs hover:bg-slate-50/60">{row.cells.map((cell, j) => <td key={j} className={`px-5 py-3.5 sm:px-6 ${j === 0 ? 'font-semibold text-slate-700' : 'text-slate-500'}`}>{cell}</td>)}</tr>)}</tbody></table></div></section>
}

function Placeholder({ title, description, icon: Icon }) {
  return <section className="grid min-h-[300px] place-items-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center"><div className="max-w-sm"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><Icon size={21} /></span><h2 className="display mt-4 text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-relaxed text-slate-500">{description}</p></div></section>
}

export default function SectionPage({ title }) {
  const body = {
    Products: <Placeholder title="Product catalog" description="Product management is available in the live owner dashboard." icon={Box} />,
    Inventory: <Placeholder title="Inventory levels" description="Live stock levels are available in the owner dashboard." icon={Box} />,
    Orders: <Placeholder title="Orders" description="Live customer orders are available in the owner dashboard." icon={PackageSearch} />,
    Customers: <Placeholder title="Customers" description="Live customer records are available in the owner dashboard." icon={Users} />,
    Analytics: <Placeholder title="Analytics overview" description="The sales performance and product insights are available on your dashboard." icon={ArrowUpRight} />,
    Reports: <Placeholder title="Reports" description="Your current sales, order, and product summaries are shown on the dashboard." icon={ClipboardList} />,
    'Browse products': <Placeholder title="Browse products" description="Browse the current product catalogue from your customer home." icon={Box} />,
    Wishlist: <Placeholder title="Your wishlist" description="Save products you would like to revisit. Your wishlist is empty right now." icon={Box} />,
    'My orders': <Placeholder title="Sign in to view orders" description="Your order history is private to your signed-in customer account." icon={PackageSearch} />,
    'Order tracking': <Placeholder title="No tracking data loaded" description="Sign in to see tracking for orders placed by your account." icon={PackageSearch} />,
    Profile: <Placeholder title="Your profile" description="Signed in as Jordan Davis · jordan@example.com" icon={Users} />,
  }
  return <div className="mx-auto max-w-[1440px] space-y-6 p-5 sm:p-8"><div><p className="mb-1.5 text-xs font-medium text-slate-400">{title}</p><h1 className="display text-[27px] font-extrabold tracking-[-1.1px]">{title}</h1></div>{body[title] ?? <Placeholder title={title} description="Choose a section from the navigation." icon={Box} />}</div>
}
