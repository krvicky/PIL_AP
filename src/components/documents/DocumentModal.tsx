import { useStore } from '../../store/useStore';
import { useDocViewer } from '../../store/useDocViewer';
import { InvoiceImage } from '../invoice/InvoiceImage';
import { Modal } from '../ui';
import {
  AddendumDocument, ApprovalEmailDocument, ContractDocument, PurchaseOrderDocument, ReceiptDocument,
} from './Documents';

/** Single viewer for every generated document. Mounted once in AppShell. */
export function DocumentModal() {
  const { doc, close } = useDocViewer();
  const { invoices, purchaseOrders, goodsReceipts, contracts, suppliers } = useStore();
  if (!doc) return null;
  const sup = (id?: string) => suppliers.find((s) => s.id === id);

  let title = 'Document';
  let body: JSX.Element = <p className="text-ta-grey-700">Document not found.</p>;

  if (doc.kind === 'invoice') {
    const inv = invoices.find((i) => i.id === doc.id);
    if (inv) { title = `Invoice ${inv.invoiceNo}`; body = <InvoiceImage invoice={inv} supplier={sup(inv.supplierId)} />; }
  } else if (doc.kind === 'po') {
    const po = purchaseOrders.find((p) => p.id === doc.id);
    if (po) { title = `Purchase order ${po.id}`; body = <PurchaseOrderDocument po={po} supplier={sup(po.supplierId)} />; }
  } else if (doc.kind === 'grn') {
    const grn = goodsReceipts.find((g) => g.id === doc.id);
    const po = purchaseOrders.find((p) => p.id === grn?.poId);
    if (grn) { title = `${grn.docType} ${grn.id}`; body = <ReceiptDocument grn={grn} supplier={sup(po?.supplierId)} />; }
  } else if (doc.kind === 'contract') {
    const c = contracts.find((k) => k.id === doc.id);
    if (c) { title = `Contract ${c.id}`; body = <ContractDocument contract={c} supplier={sup(c.supplierId)} />; }
  } else {
    for (const c of contracts) {
      const am = c.amendments.find((a) => a.id === doc.id);
      const ta = c.tempRateApprovals.find((t) => t.id === doc.id);
      if (am && am.docType === 'addendum') {
        title = `${am.title} – ${c.id}`;
        body = <AddendumDocument contract={c} amendment={am} supplier={sup(c.supplierId)} />;
      } else if (am || ta) {
        const d = (am ?? ta)!;
        title = 'Email copy';
        body = <ApprovalEmailDocument doc={d} supplier={sup(c.supplierId)} approval={ta} />;
      }
    }
  }

  return (
    <Modal open onClose={close} title={title} width={720}>
      {body}
    </Modal>
  );
}

/** Small orange link that opens a generated document. */
export function DocLink({ doc, children }: { doc: import('../../types').DocRef; children: React.ReactNode }) {
  const open = useDocViewer((s) => s.open);
  return (
    <button type="button" onClick={() => open(doc)} className="inline-flex items-center gap-1 text-sm font-semibold text-ta-orange hover:underline">
      {children}
    </button>
  );
}
