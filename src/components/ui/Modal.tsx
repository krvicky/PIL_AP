import { X } from 'lucide-react';
import type { ReactNode } from 'react';

export function Modal({ open, title, onClose, children, footer, width = 560 }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: number;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]" onClick={onClose}>
      <div className="rounded-card bg-white shadow-float" style={{ width }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ta-grey-150 px-6 py-4">
          <h3 className="font-display text-md font-medium">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-bar p-1 text-ta-charcoal hover:bg-ta-grey-100" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-ta-grey-150 bg-ta-grey-50 px-6 py-3">{footer}</div>}
      </div>
    </div>
  );
}
