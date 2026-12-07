import clsx from 'clsx';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

const TIER = { primary: 'bg-ta-orange', secondary: 'bg-ta-charcoal', tertiary: 'bg-ta-grey-500' };

/** Guide §4.1 section header bar: icon + white bold label on a filled bar. */
export function HeaderBar({ tier = 'secondary', icon: Icon, children, className }: {
  tier?: keyof typeof TIER; icon?: LucideIcon; children: ReactNode; className?: string;
}) {
  return (
    <div className={clsx('inline-flex items-center gap-2 rounded-bar px-3.5 py-1.5 font-body text-base font-bold text-white', TIER[tier], className)}>
      {Icon && <Icon size={16} strokeWidth={2} />}
      {children}
    </div>
  );
}
