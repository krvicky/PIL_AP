import type { ReactNode } from 'react';

/** Guide §7 KPI tile: big orange Poppins number, charcoal label, #F2F2F2 tile. */
export function KpiTile({ value, label, sub }: { value: ReactNode; label: string; sub?: ReactNode }) {
  return (
    <div className="rounded-card bg-ta-grey-100 px-5 py-4">
      <div className="font-display text-[34px] font-medium leading-tight text-ta-orange">{value}</div>
      <div className="text-[13px] text-ta-charcoal">{label}</div>
      {sub && <div className="mt-1 text-[12px] text-ta-grey-700">{sub}</div>}
    </div>
  );
}
