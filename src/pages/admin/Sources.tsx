import { FolderOpen, Mail, Network, Upload, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button, ConnectorTile, DataTable, Field, HeaderBar, Input, Modal, PageHeader, Select, SourceBadge, StatusChip, TextArea,
} from '../../components/ui';
import { fmtDateTime, fmtMoney } from '../../format';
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
  const navigate = useNavigate();
  const [f, setF] = useState(EMPTY);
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
    const id = addManualInvoice(form);
    setF(EMPTY);
    setTried(false);
    onClose();
    navigate(`/analyst/invoice/${id}`);
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] || undefined : undefined);

  return (
    <Modal open={open} onClose={onClose} title="Manual upload" width={640}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit}>Submit invoice</Button></>}>
      <p className="mb-4 text-[13px] text-ta-grey-700">Manual upload is an exception route. A reason and supporting proof are required.</p>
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
    </Modal>
  );
}

export function Sources() {
  const { invoiceConnectors, invoices, suppliers } = useStore();
  const [open, setOpen] = useState(false);
  const recent = [...invoices].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).slice(0, 8);

  return (
    <div>
      <PageHeader title="Invoice sources" subtitle="Where supplier invoices come from, and how many arrived today." />
      <div className="grid grid-cols-4 gap-5">
        {invoiceConnectors.map((c) => (
          <ConnectorTile key={c.id} connector={c} icon={ICON[c.id]}
            action={c.id === 'manual' ? <Button size="sm" variant="secondary" onClick={() => setOpen(true)}><Upload size={14} /> Upload invoice</Button> : undefined} />
        ))}
      </div>
      <div className="mt-8">
        <HeaderBar tier="secondary" className="mb-3">Recently received</HeaderBar>
        <DataTable
          rows={recent}
          rowKey={(r) => r.id}
          columns={[
            { key: 'no', header: 'Invoice no', render: (r) => <b>{r.invoiceNo}</b> },
            { key: 'sup', header: 'Supplier', render: (r) => suppliers.find((s) => s.id === r.supplierId)?.name },
            { key: 'src', header: 'Source', render: (r) => <SourceBadge source={r.source} /> },
            { key: 'status', header: 'Status', render: (r) => <StatusChip status={r.status} /> },
            { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoney(r.amount, r.currency) },
            { key: 'recv', header: 'Received', render: (r) => fmtDateTime(r.receivedAt) },
          ]}
        />
      </div>
      <ManualUploadModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
