import clsx from 'clsx';
import { FileText } from 'lucide-react';
import { fmtAmt, fmtMoney, fmtQty } from '../../format';
import { poBalance } from '../../store/selectors';
import type { Contract, GoodsReceipt, Invoice, PurchaseOrder } from '../../types';
import { DocLink } from '../documents/DocumentModal';
import { Dot, ProgressBar } from '../ui';

function DocCard({ title, sub, rows, link }: { title: string; sub?: string; rows: [string, string][]; link?: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-card bg-ta-grey-100 p-3">
      <div className="text-sm font-semibold text-ta-charcoal">{title}</div>
      {sub && <div className="text-caption text-ta-grey-700">{sub}</div>}
      <dl className="mt-2 flex-1 space-y-1 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <dt className="text-ta-grey-700">{k}</dt><dd className="text-right">{v}</dd>
          </div>
        ))}
      </dl>
      {link && <div className="mt-2">{link}</div>}
    </div>
  );
}

export function ThreeWayMatch({ invoice, po, grns, contract }: { invoice: Invoice; po?: PurchaseOrder; grns: GoodsReceipt[]; contract?: Contract }) {
  const grn = grns[0];
  const confirmed = (desc: string) => grns.flatMap((g) => g.lines).filter((l) => l.description === desc).reduce((a, l) => a + l.qty, 0);
  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        <DocCard
          title="Purchase order"
          sub={po?.blanket ? 'Annual blanket PO' : undefined}
          rows={po ? [['PO', po.id], ['Value', fmtMoney(po.value, po.currency, 2)], ['Remaining', fmtMoney(po.value - po.consumedValue, po.currency, 2)]] : [['PO', 'Not found']]}
          link={po && <DocLink doc={{ kind: 'po', id: po.id }}><FileText size={13} /> View PO</DocLink>}
        />
        <DocCard
          title="GRN / service confirmation"
          sub={grn?.docType}
          rows={grn ? [['Document', grn.id], ['Date', grn.date], ['Vessel / voyage', grn.vessel ? `${grn.vessel} / ${grn.voyage ?? '—'}` : 'Not applicable']] : [['Document', 'None found']]}
          link={grn && <DocLink doc={{ kind: 'grn', id: grn.id }}><FileText size={13} /> View {grn.docType}</DocLink>}
        />
        <DocCard
          title="Invoice"
          rows={[['Invoice', invoice.invoiceNo], ['Lines', String(invoice.lines.length)], ['Amount', fmtMoney(invoice.amount, invoice.currency, 2)]]}
          link={<DocLink doc={{ kind: 'invoice', id: invoice.id }}><FileText size={13} /> View invoice</DocLink>}
        />
      </div>

      <table className="mt-3 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-ta-grey-300 text-left text-ta-grey-700">
            <th className="py-1 font-semibold">Line</th>
            <th className="text-right font-semibold">Contract rate</th>
            <th className="text-right font-semibold">Billed rate</th>
            <th className="text-right font-semibold">Confirmed qty</th>
            <th className="text-right font-semibold">Billed qty</th>
            <th className="w-6" />
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((l) => {
            const rate = contract?.rateCard.find((r) => r.item === l.description)?.rate;
            const conf = grn ? confirmed(l.description) : null;
            const qtyOk = conf !== null && l.qty <= conf;
            return (
              <tr key={l.description} className="border-b border-ta-grey-150">
                <td className="py-1.5">{l.description}</td>
                <td className="text-right">{rate !== undefined ? fmtAmt(rate) : '—'}</td>
                <td className={clsx('text-right', rate !== undefined && rate !== l.unitPrice && 'font-semibold')}>{fmtAmt(l.unitPrice)}</td>
                <td className="text-right">{conf !== null ? fmtQty(conf, l.unit) : '—'}</td>
                <td className={clsx('text-right', !qtyOk && 'font-semibold')}>{fmtQty(l.qty, l.unit)}</td>
                <td className="text-right"><Dot className={qtyOk ? 'bg-ta-green' : 'bg-ta-orange-deep'} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function PoBalance({ po, invoice }: { po: PurchaseOrder; invoice: Invoice }) {
  const b = poBalance(po, invoice);
  const over = b.remainingAfter < 0;
  return (
    <div className="mt-3 rounded-card border border-ta-grey-200 p-3">
      <div className="mb-2 text-sm font-semibold text-ta-charcoal">PO balance · {po.id}</div>
      <ProgressBar height={10} segments={[
        { pct: b.consumedPct, className: 'bg-ta-charcoal', label: 'Consumed so far' },
        { pct: b.thisPct, className: over ? 'bg-ta-orange-deep' : 'bg-ta-orange', label: 'This invoice' },
      ]} />
      <div className="mt-2 grid grid-cols-3 text-sm">
        <div><span className="mr-1 inline-block h-2 w-2 rounded-full bg-ta-charcoal" />Consumed so far<br /><b>{fmtMoney(b.consumed, po.currency, 2)}</b></div>
        <div><span className="mr-1 inline-block h-2 w-2 rounded-full bg-ta-orange" />This invoice<br /><b>{fmtMoney(b.thisInvoice, po.currency, 2)}</b></div>
        <div>
          <span className="mr-1 inline-block h-2 w-2 rounded-full bg-ta-grey-150" />{over ? 'Over the limit by' : 'Remaining after'}<br />
          <b className={over ? 'text-ta-orange-deep' : ''}>{fmtMoney(Math.abs(b.remainingAfter), po.currency, 2)}</b>
        </div>
      </div>
    </div>
  );
}
