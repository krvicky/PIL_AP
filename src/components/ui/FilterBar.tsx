import clsx from 'clsx';
import { ChevronDown, Search, X } from 'lucide-react';
import type { ReactNode, SelectHTMLAttributes } from 'react';

/** Toolbar above a table: search, filter pills, sort, and a result count on the right. */
export function FilterBar({ search, onSearch, placeholder = 'Search', children, count }: {
  search: string;
  onSearch: (v: string) => void;
  placeholder?: string;
  /** Filter pills, sort select, toggles. */
  children?: ReactNode;
  /** e.g. "11 of 14 invoices". */
  count?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <div className="relative w-[320px]">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ta-grey-600" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className="h-9 w-full rounded-bar border border-ta-grey-200 bg-white pl-9 pr-8 text-base outline-none transition-shadow placeholder:text-ta-grey-500 focus:border-ta-orange focus:ring-2 focus:ring-ta-orange/20"
        />
        {search && (
          <button type="button" onClick={() => onSearch('')} aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ta-grey-600 hover:text-black">
            <X size={14} />
          </button>
        )}
      </div>
      {children}
      {count !== undefined && <div className="num ml-auto text-sm text-ta-grey-700">{count}</div>}
    </div>
  );
}

/** Select styled as a pill. Shows orange when a non-default value is chosen. */
export function FilterSelect({ active, className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { active?: boolean }) {
  return (
    <span className="relative inline-flex">
      <select
        {...p}
        className={clsx(
          'h-9 appearance-none rounded-full border bg-white pl-3.5 pr-8 text-sm font-medium outline-none transition-colors focus:ring-2 focus:ring-ta-orange/20',
          active ? 'border-ta-orange bg-ta-tint-2 text-black' : 'border-ta-grey-200 text-ta-charcoal hover:border-ta-grey-400',
          className,
        )}
      >
        {children}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ta-charcoal" />
    </span>
  );
}

/** Checkbox toggle styled as a pill. */
export function FilterToggle({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className={clsx(
      'inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors',
      checked ? 'border-ta-orange bg-ta-tint-2 text-black' : 'border-ta-grey-200 bg-white text-ta-charcoal hover:border-ta-grey-400',
    )}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-ta-orange" />
      {children}
    </label>
  );
}
