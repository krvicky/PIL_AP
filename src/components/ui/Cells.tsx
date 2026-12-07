import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { fmtAmt } from '../../format';

/** "Lion City Marine Fuels" -> "LC". */
export const initials = (name: string) =>
  name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

// Avatar tints from the ta palette, picked by a stable hash of the name.
const TINTS = [
  'bg-ta-tint text-ta-brown',
  'bg-ta-grey-150 text-ta-charcoal',
  'bg-ta-tint-2 text-ta-orange-deep',
  'bg-ta-hitl text-ta-brown',
];
const tintFor = (name: string) => TINTS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.length];

export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-bar text-caption font-semibold ${tintFor(name)}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/** Supplier name with an initials avatar and an optional sub-line. */
export function SupplierCell({ name, sub }: { name?: string; sub?: ReactNode }) {
  if (!name) return <span className="text-ta-grey-600">—</span>;
  return (
    <span className="flex min-w-[12rem] items-center gap-2.5">
      <Avatar name={name} />
      <span className="min-w-0">
        <span className="block font-medium text-black">{name}</span>
        {sub && <span className="block text-sm text-ta-grey-700">{sub}</span>}
      </span>
    </span>
  );
}

/** Amount with a muted currency code and tabular figures. */
export function MoneyCell({ amount, currency = 'USD', digits = 2 }: { amount: number; currency?: string; digits?: number }) {
  const v = digits === 2 ? fmtAmt(amount) : amount.toLocaleString('en-US', { maximumFractionDigits: digits });
  return (
    <span className="num whitespace-nowrap">
      <span className="mr-1 text-sm text-ta-grey-600">{currency}</span>
      <span className="font-semibold text-black">{v}</span>
    </span>
  );
}

/** Friendly empty state for tables and lists. */
export function EmptyState({ icon: Icon = Inbox, title, hint }: { icon?: LucideIcon; title: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ta-tint-2">
        <Icon size={20} strokeWidth={1.5} className="text-ta-orange" />
      </span>
      <div className="mt-3 font-medium text-black">{title}</div>
      {hint && <div className="mt-0.5 text-sm text-ta-grey-700">{hint}</div>}
    </div>
  );
}
