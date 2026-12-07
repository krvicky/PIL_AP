import type { ReactNode } from 'react';

/** Page title top-left: orange Poppins (Tiger signature) with a one-line grey subtitle. */
export function PageHeader({ title, subtitle, actions, back }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-6">
      <div className="min-w-0">
        {back && <div className="mb-1 text-sm">{back}</div>}
        <h1 className="font-display text-lg font-medium text-ta-orange">{title}</h1>
        {subtitle && <p className="mt-0.5 text-base text-ta-grey-700">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
