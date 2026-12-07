import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

const VARIANT = {
  primary: 'bg-ta-orange text-white shadow-card hover:bg-[#E5800F] disabled:bg-ta-grey-300 disabled:text-ta-grey-600',
  secondary: 'border border-ta-grey-200 bg-white text-black hover:border-ta-orange hover:text-ta-orange disabled:border-ta-grey-300 disabled:text-ta-grey-600',
  ghost: 'text-ta-charcoal hover:bg-ta-grey-100 disabled:text-ta-grey-600',
  destructive: 'border border-ta-orange-deep bg-white text-ta-orange-deep hover:bg-ta-tint-2',
};

/** Guide §4.5 buttons. */
export function Button({ variant = 'primary', size = 'md', className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANT; size?: 'sm' | 'md';
}) {
  return (
    <button
      type="button"
      {...rest}
      className={clsx(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-bar font-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ta-orange/40 disabled:cursor-not-allowed',
        size === 'sm' ? 'h-8 px-3 text-sm' : 'h-9 px-4 text-base',
        VARIANT[variant],
        className,
      )}
    />
  );
}
