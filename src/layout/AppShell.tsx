import clsx from 'clsx';
import { ChevronDown, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { APP_NAME, LOGO_SRC } from '../config';
import { USERS, useStore } from '../store/useStore';
import type { Persona } from '../types';
import { DocumentModal } from '../components/documents/DocumentModal';
import { PERSONAS, personaFromPath } from './nav';

export function ResetDemoLink({ className }: { className?: string }) {
  const resetDemo = useStore((s) => s.resetDemo);
  return (
    <button
      type="button"
      onClick={() => {
        if (window.confirm('Reset all demo data to the original seed?')) resetDemo();
      }}
      className={clsx('inline-flex items-center gap-1.5 text-[13px] text-ta-charcoal hover:text-ta-orange', className)}
    >
      <RotateCcw size={14} /> Reset demo data
    </button>
  );
}

function GlobalSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const invoices = useStore((s) => s.invoices);
  const suppliers = useStore((s) => s.suppliers);
  const navigate = useNavigate();
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return invoices
      .map((i) => ({ inv: i, sup: suppliers.find((s) => s.id === i.supplierId)?.name ?? '' }))
      .filter(({ inv, sup }) =>
        [inv.invoiceNo, sup, inv.vessel, inv.voyage, inv.poId].some((f) => f.toLowerCase().includes(t)),
      )
      .slice(0, 8);
  }, [q, invoices, suppliers]);

  return (
    <div className="relative w-[420px]">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ta-grey-600" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search invoice, supplier, vessel or PO"
        className="w-full rounded-bar border border-ta-grey-200 bg-white py-2 pl-9 pr-3 text-[14px] outline-none focus:border-ta-orange"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 rounded-card border border-ta-grey-200 bg-white shadow-float">
          {results.map(({ inv, sup }) => (
            <button
              key={inv.id}
              type="button"
              onMouseDown={() => { navigate(`/analyst/invoice/${inv.id}`); setQ(''); }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-[14px] hover:bg-ta-tint-2"
            >
              <span><b>{inv.invoiceNo}</b> · {sup}</span>
              <span className="text-[12px] text-ta-grey-700">{inv.vessel}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PersonaSwitcher({ persona }: { persona: Persona }) {
  const navigate = useNavigate();
  return (
    <div className="relative">
      <select
        value={persona}
        onChange={(e) => navigate(PERSONAS[e.target.value as Persona].home)}
        className="appearance-none rounded-bar border border-ta-grey-200 bg-white py-2 pl-3 pr-8 text-[14px] outline-none focus:border-ta-orange"
        aria-label="Switch persona"
      >
        {(Object.keys(PERSONAS) as Persona[]).map((p) => (
          <option key={p} value={p}>View as: {PERSONAS[p].label}</option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ta-charcoal" />
    </div>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const persona = personaFromPath(pathname);
  const cfg = PERSONAS[persona];
  const user = USERS[persona];
  const initials = user.name.split(' ').map((p) => p[0]).join('');

  return (
    <div className="flex h-full">
      {/* Left rail */}
      <aside className="relative flex w-[232px] shrink-0 flex-col bg-ta-grey-50">
        {/* Guide §5.2 corner quarter-circle, kept subtle */}
        <span className="absolute left-0 top-0 h-6 w-6 rounded-br-full bg-ta-orange opacity-80" aria-hidden />
        <Link to="/" className="block px-6 pb-4 pt-7">
          <img src={LOGO_SRC} alt="Tiger Analytics" className="h-9" />
        </Link>
        <div className="px-6 pb-2 font-display text-[13px] font-medium text-ta-grey-700">{APP_NAME}</div>
        <div className="px-6 pb-3 text-[12px] font-bold text-ta-orange">{cfg.label}</div>
        <nav className="flex flex-col gap-0.5 px-3">
          {cfg.nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-2.5 rounded-bar border-l-[3px] px-3 py-2 text-[15px]',
                  isActive ? 'border-ta-orange bg-white font-bold text-black' : 'border-transparent text-ta-charcoal hover:bg-ta-grey-100',
                )
              }
            >
              <n.icon size={17} strokeWidth={1.5} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 px-6 pb-6">
          <ResetDemoLink />
          <Link to="/" className="text-[13px] text-ta-charcoal hover:text-ta-orange">← Back to start</Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b-2 border-ta-orange bg-white px-10">
          <GlobalSearch />
          <div className="flex items-center gap-4">
            <PersonaSwitcher persona={persona} />
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ta-grey-150 text-[13px] font-bold text-ta-charcoal">
                {initials}
              </span>
              <div className="leading-tight">
                <div className="text-[14px] font-bold">{user.name}</div>
                <div className="text-[12px] text-ta-grey-700">{user.role}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto px-10 py-8">
          <Outlet />
        </main>
        <DocumentModal />
      </div>
    </div>
  );
}
