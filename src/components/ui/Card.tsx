import clsx from 'clsx';
import type { ReactNode } from 'react';

/** White card with a hairline border (deviation from guide §4.2 grey card, for a cleaner look on the grey canvas). */
export function Card({ children, className, title, actions }: {
  children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode;
}) {
  return (
    <div className={clsx('rounded-card border border-ta-grey-150 bg-white p-5 shadow-card', className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h3 className="font-display text-md font-medium text-black">{title}</h3>}
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}

/** Guide §4.2 highlight container. Use at most once per screen. */
export function HighlightCard({ children, className, title }: { children: ReactNode; className?: string; title?: ReactNode }) {
  return (
    <div className={clsx('rounded-hero border-[1.5px] border-[#683A06] bg-ta-tint p-5', className)}>
      {title && <h3 className="mb-2 font-display text-md font-medium text-black">{title}</h3>}
      {children}
    </div>
  );
}

/** White panel with a thin border, for tables and lists that sit on the white canvas. */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('rounded-card border border-ta-grey-150 bg-white shadow-card', className)}>{children}</div>;
}
