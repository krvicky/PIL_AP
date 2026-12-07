import { useState } from 'react';
import type { Invoice, Supplier } from '../../types';
import { InvoiceDocument } from '../documents/Documents';

/** Shows /samples/invoices/<no>.png; if missing, renders the invoice document from its data. */
export function InvoiceImage({ invoice, supplier }: { invoice: Invoice; supplier?: Supplier }) {
  const [failed, setFailed] = useState(false);
  if (!failed) {
    return (
      <img src={invoice.imagePath} alt={`Invoice ${invoice.invoiceNo}`} onError={() => setFailed(true)}
        className="w-full rounded-card border border-ta-grey-200 bg-white" />
    );
  }
  return <InvoiceDocument invoice={invoice} supplier={supplier} />;
}
