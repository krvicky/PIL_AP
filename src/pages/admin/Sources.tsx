import { FolderOpen, Mail, Network, RefreshCw, Upload, type LucideIcon } from 'lucide-react';
import { IntakeStepper } from '../../components/agent/IntakeStepper';
import { useState } from 'react';
import {
  MoneyCell, SupplierCell,
  Button, ConnectorTile, DataTable, Field, HeaderBar, Input, Modal, PageHeader, Select, SourceBadge, StatusChip, TextArea,
} from '../../components/ui';
import { fmtDateTime } from '../../format';
import { useStore, type ManualUploadForm } from '../../store/useStore';

const ICON: Record<string, LucideIcon> = { edi: Network, email: Mail, sharepoint: FolderOpen, manual: Upload };

const REASONS = [
  'Supplier cannot send via EDI or email',
  'Original lost in transit; supplier sent a copy',
  'Paper invoice received at port office',
  'Other (explain below)',
];

const EMPTY = { fileName: '', reason: REASONS[0], reasonNote: '', proofFileName: '', supplierId: '', poId: '', invoiceNo: '', amount: '', vessel: '', voyage: '' };

function ManualUploadModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { suppliers, purchaseOrders, addManualInvoice } = useStore();
  const [f, setF] = useState(EMPTY);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const reasonText = f.reason.startsWith('Other') ? f.reasonNote.trim() : f.reason;
  const errors = {
    fileName: !f.fileName && 'Attach the invoice file.',
    reason: !reasonText && 'Give a reason for the manual upload.',
    proofFileName: !f.proofFileName && 'Supporting proof is required.',
    supplierId: !f.supplierId && 'Pick a supplier.',
    poId: !f.poId && 'Pick a PO.',
    invoiceNo: !f.invoiceNo.trim() && 'Enter the invoice number.',
    amount: !(Number(f.amount) > 0) && 'Enter the amount.',
  };
  const valid = Object.values(errors).every((e) => !e);
  const pos = purchaseOrders.filter((p) => p.supplierId === f.supplierId);

  const submit = () => {
    setTried(true);
    if (!valid) return;
    const form: ManualUploadForm = {
      fileName: f.fileName, reason: reasonText, proofFileName: f.proofFileName, supplierId: f.supplierId, poId: f.poId,
      invoiceNo: f.invoiceNo.trim(), amount: Number(f.amount), vessel: f.vessel || 'Not stated', voyage: f.voyage || '—',
    };
    setSubmittedId(addManualInvoice(form));
    setF(EMPTY);
    setTried(false);
  };
  const close = () => { setSubmittedId(null); onClose(); };
  const err = (k: keyof typeof errors) => (tried ? errors[k] || undefined : undefined);

  return (
    <Modal open={open} onClose={close} title={submittedId ? 'Manual upload · agent checks' : 'Manual upload'} width={submittedId ? 880 : 640}
      footer={submittedId
        ? <Button onClick={close}>Done</Button>
        : <><Button variant="ghost" onClick={close}>Cancel</Button><Button onClick={submit}>Submit invoice</Button></>}>
      {submittedId ? <IntakeStepper invoiceId={submittedId} /> : <>
      <p className="mb-4 text-sm text-ta-grey-700">Manual upload is an exception route. A reason and supporting proof are required.</p>
      <div className="grid grid-cols-2 gap-x-4">
        <Field label="Invoice file" required error={err('fileName')}>
          <Input type="file" accept=".pdf,.png,.jpg" onChange={(e) => setF({ ...f, fileName: e.target.files?.[0]?.name ?? '' })} />
        </Field>
        <Field label="Supporting proof" required hint="For example the supplier's cover email" error={err('proofFileName')}>
          <Input type="file" onChange={(e) => setF({ ...f, proofFileName: e.target.files?.[0]?.name ?? '' })} />
        </Field>
      </div>
      <Field label="Reason for manual upload" required error={err('reason')}>
        <Select value={f.reason} onChange={set('reason')}>{REASONS.map((r) => <option key={r}>{r}</option>)}</Select>
      </Field>
      {f.reason.startsWith('Other') && (
        <Field label="Explain the reason" required><TextArea value={f.reasonNote} onChange={set('reasonNote')} /></Field>
      )}
      <div className="grid grid-cols-2 gap-x-4">
        <Field label="Supplier" required error={err('supplierId')}>
          <Select value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: e.target.value, poId: '' })}>
            <option value="">Select…</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
        <Field label="Purchase order" required error={err('poId')}>
          <Select value={f.poId} onChange={set('poId')} disabled={!f.supplierId}>
            <option value="">Select…</option>
            {pos.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.description}</option>)}
          </Select>
        </Field>
        <Field label="Invoice number" required error={err('invoiceNo')}><Input value={f.invoiceNo} onChange={set('invoiceNo')} /></Field>
        <Field label="Amount (USD)" required error={err('amount')}><Input type="number" min={0} value={f.amount} onChange={set('amount')} /></Field>
        <Field label="Vessel"><Input value={f.vessel} onChange={set('vessel')} /></Field>
        <Field label="Voyage"><Input value={f.voyage} onChange={set('voyage')} /></Field>
      </div>
      </>}
    </Modal>
  );
}

export function Sources() {
  const { invoiceConnectors, invoices, suppliers, syncSource } = useStore();
  const [open, setOpen] = useState(false);
  const [synced, setSynced] = useState<{ id: string | null; connector: string } | null>(null);
  const sync = (connector: string) => setSynced({ id: syncSource(connector), connector });
  const recent = [...invoices].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).slice(0, 8);

  return (
    <div>
      <PageHeader title="Invoice sources" subtitle="Where supplier invoices come from. New invoices go straight through the four agent checks." />
      <div className="grid grid-cols-4 gap-5">
        {invoiceConnectors.map((c) => (
          <ConnectorTile key={c.id} connector={c} icon={ICON[c.id]}
            receivedLabel="received this month"
            action={c.id === 'manual'
              ? <Button size="sm" variant="secondary" onClick={() => setOpen(true)}><Upload size={14} /> Upload invoice</Button>
              : <Button size="sm" variant="secondary" onClick={() => sync(c.id)}><RefreshCw size={14} /> Sync now</Button>} />
        ))}
      </div>
      {synced && (
        <div className="mt-6">
          <HeaderBar tier="secondary" className="mb-3">Intake · {invoiceConnectors.find((c) => c.id === synced.connector)?.name}</HeaderBar>
          {synced.id
            ? <IntakeStepper key={synced.id} invoiceId={synced.id} />
            : <p className="text-base text-ta-grey-700">No new invoices waiting at this source.</p>}
        </div>
      )}
      <div className="mt-8">
        <HeaderBar tier="secondary" className="mb-3">Recently received</HeaderBar>
        <DataTable
          rows={recent}
          rowKey={(r) => r.id}
          columns={[
            { key: 'no', header: 'Invoice no', width: 'shrink', render: (r) => <span className="id-text">{r.invoiceNo}</span> },
            { key: 'sup', header: 'Supplier', render: (r) => <SupplierCell name={suppliers.find((s) => s.id === r.supplierId)?.name} /> },
            { key: 'src', header: 'Source', width: 'shrink', render: (r) => <SourceBadge source={r.source} /> },
            { key: 'status', header: 'Status', width: 'shrink', render: (r) => <StatusChip status={r.status} /> },
            { key: 'amt', header: 'Amount', align: 'right', width: 'shrink', render: (r) => <MoneyCell amount={r.amount} currency={r.currency} digits={0} /> },
            { key: 'recv', header: 'Received', width: 'shrink', render: (r) => fmtDateTime(r.receivedAt) },
          ]}
        />
      </div>
      <ManualUploadModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
