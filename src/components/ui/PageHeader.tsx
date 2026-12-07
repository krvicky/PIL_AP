import type { ReactNode } from 'react';

/** Page title top-left (Poppins Medium 28px) with a one-line subtitle. */
export function PageHeader({ title, subtitle, actions, back }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-6">
      <div>
        {back}
        <h1 className="font-display text-[28px] font-medium leading-tight text-black">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-ta-grey-700">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
