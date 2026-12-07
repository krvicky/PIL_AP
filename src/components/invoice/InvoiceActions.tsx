import { ArrowUpRight, CheckCircle2, CornerUpLeft, Sparkles, SkipForward } from 'lucide-react';
import { useState } from 'react';
import { missingFields } from '../../data/checks';
import { statusLabel } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { CorrectableField, Invoice, SuggestedActionType } from '../../types';
import { DraftEmail } from '../documents/Documents';
import { Button, Field, Input, Modal, TextArea } from '../ui';

type NoteAction = Exclude<SuggestedActionType, 'approve'>;
const NOTE_CFG: Record<NoteAction, { title: string; label: string; required: boolean; confirm: string }> = {
  send_back: { title: 'Send back to supplier', label: 'Message to supplier', required: true, confirm: 'Send back' },
  override: { title: 'Override and continue', label: 'Why are you overriding?', required: true, confirm: 'Override and continue' },
  escalate: { title: 'Escalate to manager', label: 'Note for the manager', required: false, confirm: 'Escalate' },
};
export const ACTION_LABEL: Record<SuggestedActionType, string> = {
  approve: 'Approve to payment queue',
  send_back: 'Send back to supplier',
  override: 'Override and continue',
  escalate: 'Escalate to manager',
};
const DRAFT_LABEL = { email: 'Draft email', credit_note: 'Draft credit note request', quantity_dispute: 'Draft quantity dispute' };

export const isActionable = (inv: Invoice) => inv.status === 'needs_action';

/** Owns the confirm modal so both the suggestion card and the action bar can trigger actions. */
export function useInvoiceActions(invoice: Invoice) {
  const { approveToPayment, sendBackToSupplier, overrideAndContinue, escalate } = useStore();
  const [pending, setPending] = useState<NoteAction | 'approve' | null>(null);
  const [note, setNote] = useState('');
  const [fields, setFields] = useState<Partial<Record<CorrectableField, string>>>({});
  const [tried, setTried] = useState(false);
  const missing = missingFields(invoice.checks.completeness);

  const run = (a: SuggestedActionType, prefill = '') => {
    setNote(prefill);
    setFields({});
    setTried(false);
    setPending(a);
  };
  const cfg = pending && pending !== 'approve' ? NOTE_CFG[pending] : null;
  const close = () => setPending(null);
  const confirm = () => {
    setTried(true);
    if (pending === 'approve') approveToPayment(invoice.id);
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
        <p>Release <b>{invoice.invoiceNo}</b> ({invoice.currency} {invoice.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}) to the payment queue?</p>
      ) : (
        <>
          {pending === 'override' && missing.length > 0 && (
            <div className="mb-3 rounded-card bg-ta-hitl p-3">
              <div className="mb-2 text-[13px]">Missing on the invoice. Enter the value if you have confirmed it (optional):</div>
              {missing.map((m) => (
                <Field key={m.field} label={m.label}>
                  <Input value={fields[m.field] ?? ''} placeholder={m.field === 'voyage' ? 'e.g. 0098E' : ''}
                    onChange={(e) => setFields({ ...fields, [m.field]: e.target.value })} />
                </Field>
              ))}
            </div>
          )}
          <Field label={cfg?.label ?? ''} required={cfg?.required} error={tried && cfg?.required && !note.trim() ? 'A comment is required.' : undefined}>
            <TextArea rows={pending === 'send_back' ? 8 : 3} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
          </Field>
        </>
      )}
    </Modal>
  );
  return { run, modal };
}

export function SuggestedActionCard({ invoice, onApply }: { invoice: Invoice; onApply: (a: SuggestedActionType, prefill: string) => void }) {
  const s = invoice.suggestedAction;
  const actionable = isActionable(invoice);
  const [showDraft, setShowDraft] = useState(false);
  const prefill = s.draft ? s.draft.body.join('\n\n') : s.action === 'approve' ? '' : s.rationale;
  return (
    <div className="rounded-card border border-ta-grey-300 bg-ta-hitl p-4">
      <div className="flex items-center gap-2">
        <Sparkles size={16} className="text-ta-orange" />
        <span className="font-display text-[15px] font-medium">Agent suggested action</span>
        <span className="rounded-[2px] border border-ta-charcoal bg-white px-1.5 font-diagram text-[11px]">Draft · you confirm</span>
      </div>
      <div className="mt-2 font-bold">{ACTION_LABEL[s.action]}</div>
      <p className="text-[14px]">{s.rationale}</p>
      {s.draft && (
        <button type="button" onClick={() => setShowDraft(!showDraft)} className="mt-2 text-[13px] font-bold text-ta-orange hover:underline">
          {showDraft ? 'Hide' : 'Show'} {DRAFT_LABEL[s.draft.kind].toLowerCase()}
        </button>
      )}
      {s.draft && showDraft && <div className="mt-2"><DraftEmail draft={s.draft} /></div>}
      {actionable && (
        <Button size="sm" variant="secondary" className="mt-3 bg-white" onClick={() => onApply(s.action, prefill)}>
          {s.draft ? `Use this draft: ${ACTION_LABEL[s.action].toLowerCase()}` : `Use this suggestion: ${ACTION_LABEL[s.action].toLowerCase()}`}
        </Button>
      )}
    </div>
  );
}

export function ActionBar({ invoice, onAction }: { invoice: Invoice; onAction: (a: SuggestedActionType) => void }) {
  if (!isActionable(invoice)) {
    const cleared = invoice.status === 'payment_queue' && invoice.clearedBy === 'agents'
      ? 'Cleared by agents, no human touch.'
      : invoice.status === 'processing' ? 'Agents are running the checks…' : 'No further analyst action needed.';
    return (
      <div className="border-t border-ta-grey-200 bg-white px-1 py-3 text-[14px] text-ta-grey-700">
        Status: <b className="text-black">{statusLabel[invoice.status]}</b>. {cleared}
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
