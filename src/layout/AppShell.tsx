import clsx from 'clsx';
import { ChevronDown, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { APP_NAME, LOGO_SRC } from '../config';
import { queueCount } from '../store/selectors';
import { USERS, useStore } from '../store/useStore';
import type { Persona } from '../types';
import { AgentLegend } from '../components/agent/Agent';
import { DocumentModal } from '../components/documents/DocumentModal';
import { InvoiceViewerModal } from '../components/invoice/InvoiceViewerModal';
import { useInvoiceViewer } from '../store/useInvoiceViewer';
import { Toast } from '../components/ui/Toast';
import { initials as toInitials } from '../components/ui/Cells';
import { PERSONAS, personaFromPath } from './nav';

function GlobalSearch() {
  const { pathname } = useLocation();
  const openFull = useInvoiceViewer((s) => s.open);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const invoices = useStore((s) => s.invoices);
  const suppliers = useStore((s) => s.suppliers);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  // "/" focuses the search from anywhere, unless the user is already typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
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
        ref={inputRef}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search invoice, supplier, vessel or PO"
        className="peer h-9 w-full rounded-bar border border-ta-grey-200 bg-ta-grey-50 pl-9 pr-9 text-base outline-none transition-colors placeholder:text-ta-grey-500 focus:border-ta-orange focus:bg-white focus:ring-2 focus:ring-ta-orange/20"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-ta-grey-200 bg-white px-1.5 font-mono text-caption text-ta-grey-600 peer-focus:hidden">/</kbd>
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 rounded-card border border-ta-grey-200 bg-white shadow-float">
          {results.map(({ inv, sup }) => (
            <button
              key={inv.id}
              type="button"
              onMouseDown={() => {
                if (personaFromPath(pathname) === 'analyst') navigate(`/analyst/invoice/${inv.id}`, { state: { from: pathname } });
                else openFull(inv.id);
                setQ('');
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-base hover:bg-ta-tint-2"
            >
              <span><span className="id-text">{inv.invoiceNo}</span> · {sup}</span>
              <span className="text-caption text-ta-grey-700">{inv.vessel}</span>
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
        className="appearance-none rounded-bar border border-ta-grey-200 bg-white py-2 pl-3 pr-8 text-base outline-none focus:border-ta-orange focus:ring-2 focus:ring-ta-orange/20"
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
  const initials = toInitials(user.name);
  const invoices = useStore((s) => s.invoices);

  return (
    <div className="flex h-full">
      {/* Left rail */}
      <aside className="relative flex w-[16.5rem] shrink-0 flex-col border-r border-ta-grey-150 bg-white">
        {/* Guide §5.2 corner quarter-circle, kept subtle */}
        <span className="absolute left-0 top-0 h-6 w-6 rounded-br-full bg-ta-orange opacity-80" aria-hidden />
        <Link to="/" className="block px-6 pb-3 pt-7">
          <img src={LOGO_SRC} alt="Tiger Analytics" className="h-12 w-auto" />
        </Link>
        <div className="mx-6 mb-4 border-b border-ta-grey-150 pb-4">
          <div className="font-display text-md font-medium leading-snug text-ta-orange">{APP_NAME}</div>
          <div className="label-caps mt-0.5">{cfg.label} workspace</div>
        </div>
        <nav className="flex flex-col gap-0.5 px-3">
          {cfg.nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                clsx(
                  'flex h-10 items-center gap-2.5 whitespace-nowrap rounded-bar border-l-[3px] px-3 text-base font-medium transition-colors',
                  isActive ? 'border-ta-orange bg-ta-tint-2 text-black' : 'border-transparent text-ta-grey-700 hover:bg-ta-grey-50 hover:text-black',
                )
              }
            >
              <n.icon size={17} strokeWidth={1.5} />
              <span className="flex-1">{n.label}</span>
              {n.count && (
                <span className="num min-w-[1.5rem] rounded-full bg-ta-grey-150 px-2 text-center text-caption font-semibold text-ta-charcoal">{queueCount(invoices, n.count)}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 px-6 pb-6">
          <Link to="/" className="text-sm text-ta-charcoal hover:text-ta-orange">← Back to start</Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-ta-grey-150 border-t-2 border-t-ta-orange bg-white px-8">
          <div className="flex items-center gap-5">
            <GlobalSearch />
            <AgentLegend />
          </div>
          <div className="flex items-center gap-4">
            <PersonaSwitcher persona={persona} />
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ta-tint text-sm font-semibold text-ta-brown">
                {initials}
              </span>
              <div className="leading-tight">
                <div className="text-base font-medium">{user.name}</div>
                <div className="text-caption text-ta-grey-700">{user.role}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto bg-ta-grey-50 px-8 py-7">
          <div className="mx-auto w-full max-w-[1680px]">
            <Outlet />
          </div>
        </main>
        <InvoiceViewerModal />
        <DocumentModal />
        <Toast />
      </div>
    </div>
  );
}
