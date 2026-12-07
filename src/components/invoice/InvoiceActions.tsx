import { ArrowUpRight, CheckCircle2, CornerUpLeft, SkipForward } from 'lucide-react';
import { useState } from 'react';
import { missingFields } from '../../data/checks';
import { clearedByLabel, statusLabel } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { CorrectableField, Invoice, SuggestedActionType } from '../../types';
import { AgentCard } from '../agent/Agent';
import { Button, Field, Input, Modal, TextArea } from '../ui';

type NoteAction = Exclude<SuggestedActionType, 'approve'>;
const NOTE_CFG: Record<NoteAction, { title: string; label: string; required: boolean; confirm: string }> = {
  send_back: { title: 'Send back to supplier', label: 'Message to supplier', required: true, confirm: 'Send back' },
  override: { title: 'Override and continue', label: 'Why are you overriding?', required: true, confirm: 'Override and continue' },
  escalate: { title: 'Escalate to manager', label: 'Note for the manager', required: false, confirm: 'Escalate' },
};
export const ACTION_LABEL: Record<SuggestedActionType, string> = {
  approve: 'Approve to Payables queue',
  send_back: 'Send back to supplier',
  override: 'Override and continue',
  escalate: 'Escalate to manager',
};
const DRAFT_LABEL = { email: 'Drafted email', credit_note: 'Drafted credit note request', quantity_dispute: 'Drafted dispute note' };

export const isActionable = (inv: Invoice) => inv.status === 'needs_action';

/** Owns the review/edit modal so both the agent card and the action bar can trigger actions. */
export function useInvoiceActions(invoice: Invoice) {
  const { approveToPayables, sendBackToSupplier, overrideAndContinue, escalate } = useStore();
  const [pending, setPending] = useState<SuggestedActionType | null>(null);
  const [note, setNote] = useState('');
  const [fields, setFields] = useState<Partial<Record<CorrectableField, string>>>({});
  const [tried, setTried] = useState(false);
  const missing = missingFields(invoice.checks.completeness);

  /** Open the modal, prefilled, so the user can review or edit before confirming. */
  const open = (a: SuggestedActionType, prefill = '') => {
    setNote(prefill);
    setFields({});
    setTried(false);
    setPending(a);
  };
  /** The user pressed Confirm on the agent card: run the drafted action as written. */
  const runNow = (a: SuggestedActionType, text: string) => {
    if (a === 'approve') approveToPayables(invoice.id);
    else if (a === 'send_back') sendBackToSupplier(invoice.id, text);
    else if (a === 'escalate') escalate(invoice.id, text);
    else open(a, ''); // override always needs the analyst's own comment
  };
  const cfg = pending && pending !== 'approve' ? NOTE_CFG[pending] : null;
  const close = () => setPending(null);
  const confirm = () => {
    setTried(true);
    if (pending === 'approve') approveToPayables(invoice.id);
    else if (!pending || (cfg!.required && !note.trim())) return;
    else if (pending === 'send_back') sendBackToSupplier(invoice.id, note.trim());
    else if (pending === 'override') overrideAndContinue(invoice.id, note.trim(), fields);
    else if (pending === 'escalate') escalate(invoice.id, note.trim());
    close();
  };

  const modal = (
    <Modal open={!!pending} onClose={close} title={pending === 'approve' ? ACTION_LABEL.approve : cfg?.title ?? ''}
      footer={<><Button variant="ghost" onClick={close}>Cancel</Button><Button onClick={confirm}>{pending === 'approve' ? 'Approve' : cfg?.confirm}</Button></>}>
      {pending === 'approve' ? (
        <p>Release <span className="id-text">{invoice.invoiceNo}</span> ({invoice.currency} {invoice.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}) to the Payables queue?</p>
      ) : (
        <>
          {pending === 'override' && missing.length > 0 && (
            <div className="mb-3 rounded-card bg-ta-hitl p-3">
              <div className="mb-2 text-sm">Missing on the invoice. Enter the value if you have confirmed it (optional):</div>
              {missing.map((m) => (
                <Field key={m.field} label={m.label}>
                  <Input value={fields[m.field] ?? ''} placeholder={m.field === 'voyage' ? 'e.g. 0098E' : ''}
                    onChange={(e) => setFields({ ...fields, [m.field]: e.target.value })} />
                </Field>
              ))}
            </div>
          )}
          <Field label={cfg?.label ?? ''} required={cfg?.required} error={tried && cfg?.required && !note.trim() ? 'A comment is required.' : undefined}>
            <TextArea rows={pending === 'send_back' ? 9 : 3} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
          </Field>
        </>
      )}
    </Modal>
  );
  return { open, runNow, modal };
}

/** The agent's drafted action. Confirm runs it as drafted, Edit opens it for changes. Nothing is sent without Confirm. */
export function SuggestedActionCard({ invoice, onConfirm, onEdit }: {
  invoice: Invoice; onConfirm: (a: SuggestedActionType, text: string) => void; onEdit: (a: SuggestedActionType, text: string) => void;
}) {
  const s = invoice.suggestedAction;
  const actionable = isActionable(invoice);
  const text = s.draft ? s.draft.body.join('\n\n') : s.action === 'approve' ? '' : s.rationale;
  return (
    <AgentCard
      title={s.draft ? DRAFT_LABEL[s.draft.kind] : 'Agent recommendation'}
      onConfirm={actionable ? () => onConfirm(s.action, text) : undefined}
      onEdit={actionable && s.action !== 'approve' ? () => onEdit(s.action, text) : undefined}
      confirmLabel={s.action === 'override' ? 'Confirm and add comment' : `Confirm: ${ACTION_LABEL[s.action].toLowerCase()}`}
    >
      <div className="font-semibold">{ACTION_LABEL[s.action]}</div>
      <p className="text-base">{s.rationale}</p>
      {s.draft && (
        <div className="mt-2 rounded-bar border border-ta-grey-150 bg-ta-grey-50 p-3 text-sm">
          <div><span className="text-ta-grey-700">To:</span> {s.draft.to}</div>
          <div className="mb-2"><span className="text-ta-grey-700">Subject:</span> <span className="font-medium">{s.draft.subject}</span></div>
          {s.draft.body.map((p, i) => <p key={i} className="mb-1.5">{p}</p>)}
        </div>
      )}
      {!actionable && <p className="mt-2 text-caption text-ta-grey-700">No action needed now: {statusLabel[invoice.status].toLowerCase()}.</p>}
    </AgentCard>
  );
}

export function ActionBar({ invoice, onAction }: { invoice: Invoice; onAction: (a: SuggestedActionType) => void }) {
  if (!isActionable(invoice)) {
    const note = invoice.status === 'payables_queue'
      ? `Cleared by ${clearedByLabel(invoice)}.`
      : invoice.status === 'processing' ? 'Agents are running the checks…' : 'No further analyst action needed.';
    return (
      <div className="border-t border-ta-grey-200 bg-white px-1 py-3 text-base text-ta-grey-700">
        Status: <b className="text-black">{statusLabel[invoice.status]}</b>. {note}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-2 border-t border-ta-grey-200 bg-white py-3">
      <Button onClick={() => onAction('approve')}><CheckCircle2 size={16} /> {ACTION_LABEL.approve}</Button>
      <Button variant="secondary" onClick={() => onAction('send_back')}><CornerUpLeft size={16} /> Send back</Button>
      <Button variant="secondary" onClick={() => onAction('override')}><SkipForward size={16} /> Override</Button>
      <Button variant="ghost" onClick={() => onAction('escalate')}><ArrowUpRight size={16} /> Escalate to manager</Button>
    </div>
  );
}
