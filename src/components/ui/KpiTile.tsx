import type { ReactNode } from 'react';

/** KPI tile: caption label on top, big orange Poppins number, optional sub line. */
export function KpiTile({ value, label, sub, compact }: { value: ReactNode; label: string; sub?: ReactNode; compact?: boolean }) {
  return (
    <div className="rounded-card border border-ta-grey-150 bg-white px-5 py-4 shadow-card">
      <div className="label-caps">{label}</div>
      <div className={`num mt-1.5 whitespace-nowrap font-display font-medium text-ta-orange ${compact ? 'text-xl' : 'text-2xl'}`}>{value}</div>
      {sub && <div className="mt-1 text-caption text-ta-grey-700">{sub}</div>}
    </div>
  );
}
