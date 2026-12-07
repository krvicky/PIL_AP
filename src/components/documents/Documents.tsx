import type { ReactNode } from 'react';
import { BUYER } from '../../data/names';
import { fmtAmt, fmtDate, fmtNum, fmtQty } from '../../format';
import type {
  Amendment, Contract, DraftMessage, GoodsReceipt, Invoice, PurchaseOrder, SourceDoc, Supplier, TempRateApproval,
} from '../../types';

/** Paper-style wrapper for every document generated from the data (Arial, per the guide's diagram/doc font). */
export function DocumentFrame({ children, footnote = 'Generated from demo data.' }: { children: ReactNode; footnote?: string }) {
  return (
    <div className="mx-auto w-full max-w-[640px] border border-ta-grey-200 bg-white p-8 font-diagram text-[12px] text-black">
      {children}
      <div className="mt-8 text-[11px] italic text-ta-grey-600">{footnote}</div>
    </div>
  );
}

function DocHeader({ left, title, meta }: { left: ReactNode; title: string; meta: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-ta-grey-300 pb-4">
      <div>{left}</div>
      <div className="text-right">
        <div className="text-[17px] font-bold uppercase tracking-wide">{title}</div>
        {meta}
      </div>
    </div>
  );
}

const Party = ({ label, name, lines }: { label: string; name: string; lines?: (string | undefined)[] }) => (
  <div>
    <div className="text-ta-grey-700">{label}</div>
    <div className="font-bold">{name}</div>
    {lines?.filter(Boolean).map((l, i) => <div key={i}>{l}</div>)}
  </div>
);

function KeyValues({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-1">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 border-b border-ta-grey-150 py-0.5">
          <dt className="text-ta-grey-700">{k}</dt>
          <dd className="text-right">{v === '' || v === undefined ? <span className="text-ta-grey-600"> </span> : v}</dd>
        </div>
      ))}
    </dl>
  );
}

function DocTable({ head, rows, total }: { head: string[]; rows: ReactNode[][]; total?: ReactNode }) {
  return (
    <>
      <table className="mt-4 w-full border-collapse">
        <thead>
          <tr className="border-y border-ta-grey-300 text-left">
            {head.map((h, i) => <th key={h} className={i === 0 ? 'py-1.5' : 'py-1.5 text-right'}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-ta-grey-150">
              {r.map((c, j) => <td key={j} className={j === 0 ? 'py-1.5' : 'py-1.5 text-right'}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {total && (
        <div className="mt-3 flex justify-end">
          <div className="min-w-56 border-t-2 border-black pt-2 text-right text-[14px] font-bold">{total}</div>
        </div>
      )}
    </>
  );
}

const Signatures = ({ left, right }: { left: string; right: string }) => (
  <div className="mt-8 grid grid-cols-2 gap-10">
    {[left, right].map((s) => (
      <div key={s}>
        <div className="h-8 border-b border-ta-grey-500" />
        <div className="mt-1 text-ta-grey-700">{s}</div>
      </div>
    ))}
  </div>
);

// ------------------------------------------------------------------ Invoice

export function InvoiceDocument({ invoice, supplier }: { invoice: Invoice; supplier?: Supplier }) {
  return (
    <DocumentFrame footnote="Generated preview: no scanned image is available for this invoice.">
      <DocHeader
        left={<Party label="From" name={supplier?.name ?? 'Supplier'} lines={[supplier?.address, supplier && `Tax ID: ${invoice.supplierTaxId}`]} />}
        title="Invoice"
        meta={<><div>No. {invoice.invoiceNo}</div><div>Date {fmtDate(invoice.invoiceDate)}</div></>}
      />
      <div className="grid grid-cols-[1fr_1.6fr] gap-6 py-4">
        <Party label="Bill to" name={BUYER.name} lines={[BUYER.address]} />
        <KeyValues rows={[
          ['PO number', invoice.poId], ['Contract ref', invoice.contractId],
          ['Vessel', invoice.vessel], ['Voyage', invoice.voyage],
          ['Port', invoice.port], ['Service date', invoice.serviceDate ? fmtDate(invoice.serviceDate) : ''],
          ['Currency', invoice.currency], ...(invoice.route ? [['Route', invoice.route] as [string, string]] : []),
        ]} />
      </div>
      <DocTable
        head={['Description', 'Qty', 'Unit price', 'Amount']}
        rows={invoice.lines.map((l) => [l.description, fmtQty(l.qty, l.unit), fmtAmt(l.unitPrice), fmtAmt(l.amount)])}
        total={`Total ${invoice.currency} ${fmtAmt(invoice.amount)}`}
      />
    </DocumentFrame>
  );
}

// ------------------------------------------------------------------ Purchase order

export function PurchaseOrderDocument({ po, supplier }: { po: PurchaseOrder; supplier?: Supplier }) {
  return (
    <DocumentFrame>
      <DocHeader
        left={<Party label="Buyer" name={BUYER.name} lines={[BUYER.address]} />}
        title={po.blanket ? 'Blanket purchase order' : 'Purchase order'}
        meta={<><div>No. {po.id}</div><div>Date {fmtDate(po.createdAt)}</div></>}
      />
      <div className="grid grid-cols-2 gap-6 py-4">
        <Party label="Supplier" name={supplier?.name ?? ''} lines={[supplier?.address, supplier && `Tax ID: ${supplier.taxId}`]} />
        <KeyValues rows={[['Contract ref', po.contractId], ['Currency', po.currency], ['Type', po.blanket ? 'Annual blanket' : 'Standard']]} />
      </div>
      <DocTable
        head={['Description', 'Quantity', 'Value']}
        rows={[[po.description, fmtQty(po.quantity, po.unit), fmtAmt(po.value)]]}
        total={`PO value ${po.currency} ${fmtAmt(po.value)}`}
      />
      <div className="mt-6 rounded-[2px] bg-ta-grey-100 p-3">
        <div className="mb-1 font-bold">PO status (from ERP)</div>
        <KeyValues rows={[
          ['Consumed', `${po.currency} ${fmtAmt(po.consumedValue)}`],
          ['Remaining', `${po.currency} ${fmtAmt(po.value - po.consumedValue)}`],
          ['Qty consumed', fmtQty(po.consumedQty, po.unit)],
          ['Qty remaining', fmtQty(po.quantity - po.consumedQty, po.unit)],
        ]} />
      </div>
    </DocumentFrame>
  );
}

// ------------------------------------------------------------------ GRN / service confirmation

export function ReceiptDocument({ grn, supplier }: { grn: GoodsReceipt; supplier?: Supplier }) {
  const signer = grn.docType === 'Bunker Delivery Note' ? `Chief Engineer, ${grn.vessel}`
    : grn.docType === 'Depot Repair Completion' ? 'Equipment surveyor (line)'
    : grn.docType === 'Proof of Delivery' ? 'Consignee' : `Master, ${grn.vessel || 'vessel'}`;
  return (
    <DocumentFrame>
      <DocHeader
        left={<Party label="Issued by" name={supplier?.name ?? ''} lines={[supplier?.address]} />}
        title={grn.docType}
        meta={<><div>No. {grn.id}</div><div>Date {fmtDate(grn.date)}</div><div className="mt-1 text-ta-grey-700">GRN / service confirmation</div></>}
      />
      <div className="py-4">
        <KeyValues rows={[
          ['PO number', grn.poId], ['Port', grn.port],
          ['Vessel', grn.vessel || 'Not applicable'], ['Voyage', grn.voyage || 'Not applicable'],
        ]} />
      </div>
      <DocTable
        head={['Service / product', 'Confirmed quantity']}
        rows={grn.lines.map((l) => [l.description, fmtQty(l.qty, l.unit)])}
      />
      <Signatures left={`For ${supplier?.name ?? 'supplier'}`} right={signer} />
    </DocumentFrame>
  );
}

// ------------------------------------------------------------------ Contract

export function ContractDocument({ contract, supplier }: { contract: Contract; supplier?: Supplier }) {
  return (
    <DocumentFrame>
      <DocHeader
        left={<Party label="Between" name={BUYER.name} lines={['and', supplier?.name]} />}
        title="Service contract"
        meta={<><div>Ref. {contract.id}</div><div>{fmtDate(contract.validFrom)} – {fmtDate(contract.validTo)}</div></>}
      />
      <p className="py-4">
        {supplier?.name} will provide <b>{contract.serviceType.toLowerCase()}</b> services to {BUYER.name} at the rates in
        Schedule A, with the volume discounts in Schedule B, from {fmtDate(contract.validFrom)} to {fmtDate(contract.validTo)}.
        Rates may only change by signed addendum or a written, time-bound approval from the buyer’s procurement team.
      </p>
      <div className="font-bold">Schedule A: Rate card</div>
      <DocTable head={['Item', 'Unit', 'Rate']} rows={contract.rateCard.map((r) => [r.item, r.unit, `${r.currency} ${fmtAmt(r.rate)}`])} />
      <div className="mt-5 font-bold">Schedule B: Annual volume discounts</div>
      <DocTable
        head={['Annual volume', 'Discount']}
        rows={contract.discountTiers.map((t) => [
          `${fmtNum(t.fromQty)} – ${t.toQty === null ? 'and above' : fmtNum(t.toQty)} ${contract.volumeUnit ?? ''}`, `${t.discountPct}%`,
        ])}
      />
      <Signatures left={`For ${BUYER.name}`} right={`For ${supplier?.name ?? 'supplier'}`} />
    </DocumentFrame>
  );
}

// ------------------------------------------------------------------ Addendum

export function AddendumDocument({ contract, amendment, supplier }: { contract: Contract; amendment: Amendment; supplier?: Supplier }) {
  return (
    <DocumentFrame>
      <DocHeader
        left={<Party label="Contract" name={contract.id} lines={[contract.serviceType, supplier?.name]} />}
        title={amendment.title}
        meta={<><div>Effective {fmtDate(amendment.date)}</div>{amendment.sentOn && <div>Signed {fmtDate(amendment.sentOn)}</div>}</>}
      />
      <div className="space-y-3 py-4 text-[13px]">
        {amendment.body.map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <Signatures left={`For ${BUYER.name}`} right={`For ${supplier?.name ?? 'supplier'}`} />
    </DocumentFrame>
  );
}

// ------------------------------------------------------------------ Emails

function EmailLayout({ from, to, date, subject, body, footnote }: {
  from: string; to: string; date?: string; subject: string; body: string[]; footnote?: string;
}) {
  return (
    <DocumentFrame footnote={footnote}>
      <dl className="space-y-0.5 border-b border-ta-grey-300 pb-3">
        {([['From', from], ['To', to], ...(date ? [['Date', fmtDate(date)]] : []), ['Subject', subject]] as [string, string][]).map(([k, v]) => (
          <div key={k} className="flex gap-3"><dt className="w-16 text-ta-grey-700">{k}</dt><dd className={k === 'Subject' ? 'font-bold' : ''}>{v}</dd></div>
        ))}
      </dl>
      <div className="space-y-3 pt-4 text-[13px]">{body.map((p, i) => <p key={i}>{p}</p>)}</div>
    </DocumentFrame>
  );
}

export function ApprovalEmailDocument({ doc, supplier, approval }: { doc: SourceDoc; supplier?: Supplier; approval?: TempRateApproval }) {
  return (
    <EmailLayout
      from={doc.from ?? BUYER.procurementEmail}
      to={doc.to ?? (supplier ? `billing@${supplier.emailDomain}` : '')}
      date={doc.sentOn ?? approval?.validFrom}
      subject={doc.subject ?? doc.title}
      body={doc.body}
      footnote="Email copy stored with the contract. Generated from demo data."
    />
  );
}

export function DraftEmail({ draft }: { draft: DraftMessage }) {
  return (
    <EmailLayout from={BUYER.apEmail} to={draft.to} subject={draft.subject} body={draft.body}
      footnote="Draft prepared by the agent. Nothing is sent until you confirm." />
  );
}
