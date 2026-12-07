import type { ReactNode } from 'react';

export interface Stat {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** Highlight the value in orange-deep (e.g. items over a threshold). */
  alert?: boolean;
}

/** A compact row of inline metrics inside one card, separated by dividers. */
export function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <div className="mb-4 flex divide-x divide-ta-grey-150 rounded-card border border-ta-grey-150 bg-white shadow-card">
      {stats.map((s) => (
        <div key={s.label} className="min-w-0 flex-1 px-5 py-3">
          <div className="label-caps">{s.label}</div>
          <div className={`num mt-0.5 whitespace-nowrap text-md font-semibold ${s.alert ? 'text-ta-orange-deep' : 'text-black'}`}>{s.value}</div>
          {s.hint && <div className="truncate text-caption text-ta-grey-600">{s.hint}</div>}
        </div>
      ))}
    </div>
  );
}
