import clsx from 'clsx';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const base = 'w-full rounded-bar border border-ta-grey-200 bg-white px-3 py-2 text-base text-black outline-none transition-shadow placeholder:text-ta-grey-500 focus:border-ta-orange focus:ring-2 focus:ring-ta-orange/20';

export function Field({ label, required, hint, error, children }: {
  label: string; required?: boolean; hint?: ReactNode; error?: ReactNode; children: ReactNode;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1.5 block text-sm font-medium text-ta-charcoal">
        {label}{required && <span className="text-ta-orange"> *</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-caption text-ta-grey-700">{hint}</span>}
      {error && <span className="mt-1 block text-caption text-ta-orange-deep">{error}</span>}
    </label>
  );
}
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={clsx(base, className)} />;
export const TextArea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={clsx(base, className)} />;
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={clsx(base, className)} />;
