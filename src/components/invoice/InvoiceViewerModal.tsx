import { X } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useInvoiceViewer } from '../../store/useInvoiceViewer';
import { InvoiceFullView } from './InvoiceFullView';

/** Wide in-place viewer for the read-only full analysis. Mounted once in AppShell. */
export function InvoiceViewerModal() {
  const { id, close } = useInvoiceViewer();
  const invoice = useStore((s) => s.invoices.find((i) => i.id === id));
  if (!id || !invoice) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30" onClick={close}>
      <div role="dialog" aria-label={`Full view ${invoice.invoiceNo}`} onClick={(e) => e.stopPropagation()}
        className="flex h-[88vh] w-[min(1320px,94vw)] flex-col rounded-card bg-ta-grey-50 shadow-float">
        <div className="flex items-center justify-between border-b border-ta-grey-150 bg-white px-5 py-3">
          <h3 className="font-display text-lg font-medium">Full view · {invoice.invoiceNo}</h3>
          <button type="button" onClick={close} className="rounded-bar p-1 text-ta-charcoal hover:bg-ta-grey-100" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 p-5">
          <InvoiceFullView key={invoice.id} invoice={invoice} />
        </div>
      </div>
    </div>
  );
}
