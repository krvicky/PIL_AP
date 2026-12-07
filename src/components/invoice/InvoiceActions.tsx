import clsx from 'clsx';
import { ArrowUpRight, CheckCircle2, CornerUpLeft, PauseCircle, PlayCircle, SkipForward } from 'lucide-react';
import { useState } from 'react';
import { ESCALATION_CHIPS, HOLD_REASONS } from '../../data/agents';
import { TODAY_ISO } from '../../data/clock';
import { missingFields } from '../../data/checks';
import { fmtDate } from '../../format';
import { clearedByLabel, statusLabel } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { Case, CorrectableField, HoldReason, Invoice, SuggestedActionType } from '../../types';
import { AgentCard } from '../agent/Agent';
import { Button, Field, Input, Modal, Select, TextArea } from '../ui';

/** Everything an analyst can do from the invoice detail. */
export type ActionKey = SuggestedActionType | 'hold' | 'release';

const NOTE_CFG: Record<Exclude<ActionKey, 'approve'>, { title: string; label: string; required: boolean; confirm: string }> = {
  send_back: { title: 'Send back to supplier', label: 'Message to supplier', required: true, confirm: 'Send back' },
  override: { title: 'Override and continue', label: 'Why are you overriding?', required: true, confirm: 'Override and continue' },
  escalate: { title: 'Escalate to manager', label: 'Message to the manager', required: true, confirm: 'Escalate' },
  hold: { title: 'Put on hold', label: 'Comment', required: true, confirm: 'Put on hold' },
  release: { title: 'Release hold', label: 'Comment (optional)', required: false, confirm: 'Release to Needs action' },
  ask_info: { title: 'Ask for additional information', label: 'Internal request', required: true, confirm: 'Send request and put on hold' },
};
export const ACTION_LABEL: Record<SuggestedActionType, string> = {
  approve: 'Approve to Payables queue',
  send_back: 'Send back to supplier',
  override: 'Override and continue',
  escalate: 'Escalate to manager',
  ask_info: 'Ask for additional information',
};
const DRAFT_LABEL = { email: 'Drafted email', credit_note: 'Drafted credit note request', quantity_dispute: 'Drafted dispute note', internal_request: 'Drafted internal request' };
const MANAGER_APPROVAL_NOTE = 'Need your approval: the amount is above the analyst approval limit.';

/** Above the manager approval limit an analyst cannot approve; the invoice has to go to the manager. */
export const needsManagerApproval = (inv: Invoice, limit: number) => inv.amount > limit;

export const isActionable = (inv: Invoice) => inv.status === 'needs_action';

/** Owns the review/edit dialogs so the agent card, the action bar and the reply note can trigger actions. */
export function useInvoiceActions(invoice: Invoice) {
  const { approveToPayables, sendBackToSupplier, overrideAndContinue, escalate, putOnHold, releaseHold } = useStore();
  const managerLimit = useStore((s) => s.engine.thresholds.managerApprovalAbove);
  const overLimit = needsManagerApproval(invoice, managerLimit);
  const [pending, setPending] = useState<ActionKey | null>(null);
  const [note, setNote] = useState('');
  const [fields, setFields] = useState<Partial<Record<CorrectableField, string>>>({});
  const [reason, setReason] = useState<HoldReason>(HOLD_REASONS[0]);
  const [followUp, setFollowUp] = useState('');
  const [priority, setPriority] = useState<Case['priority']>('normal');
  const [tried, setTried] = useState(false);
  const missing = missingFields(invoice.checks.completeness);

  /** Open a dialog, prefilled, so the user can review or edit before confirming. */
  const open = (a: ActionKey, prefill = '') => {
    setNote(prefill);
    setFields({});
    setReason(HOLD_REASONS[0]);
    setFollowUp('');
    setPriority('normal');
    setTried(false);
    setPending(a);
  };
  /** The user pressed Confirm on the agent card: run the drafted action as written. */
  const runNow = (a: SuggestedActionType, text: string) => {
    if (a === 'approve' && overLimit) open('escalate', MANAGER_APPROVAL_NOTE);
    else if (a === 'approve') approveToPayables(invoice.id);
    else if (a === 'ask_info') putOnHold(invoice.id, 'Awaiting internal clarification', text);
    else if (a === 'send_back') sendBackToSupplier(invoice.id, text);
    else if (a === 'escalate') open('escalate', text); // the manager message is the analyst's own words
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
    else if (pending === 'escalate') escalate(invoice.id, note.trim(), priority);
    else if (pending === 'hold') putOnHold(invoice.id, reason, note.trim(), followUp || undefined);
    else if (pending === 'release') releaseHold(invoice.id, note.trim());
    else if (pending === 'ask_info') putOnHold(invoice.id, 'Awaiting internal clarification', note.trim());
    close();
  };
  const addChip = (chip: string) => setNote((n) => (n.trim() ? `${n.trim()} ${chip}.` : `${chip}.`));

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
          {pending === 'hold' && (
            <div className="grid grid-cols-2 gap-x-4">
              <Field label="Reason" required>
                <Select value={reason} onChange={(e) => setReason(e.target.value as HoldReason)}>
                  {HOLD_REASONS.map((r) => <option key={r}>{r}</option>)}
                </Select>
              </Field>
              <Field label="Follow-up date" hint="Optional">
                <Input type="date" min={TODAY_ISO} value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
              </Field>
            </div>
          )}
          {pending === 'escalate' && (
            <div className="mb-3">
              <div className="mb-1.5 text-sm font-medium">Quick fill</div>
              <div className="flex flex-wrap gap-1.5">
                {ESCALATION_CHIPS.map((c) => (
                  <button key={c} type="button" onClick={() => addChip(c)}
                    className="rounded-full border border-ta-grey-200 bg-white px-2.5 py-1 text-sm hover:border-ta-orange hover:bg-ta-tint-2">
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Field label={cfg?.label ?? ''} required={cfg?.required} error={tried && cfg?.required && !note.trim() ? 'A comment is required.' : undefined}>
            <TextArea rows={pending === 'send_back' ? 9 : 3} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
          </Field>
          {pending === 'escalate' && (
            <div className="flex items-center gap-3 text-sm">
              <span className="font-medium">Priority</span>
              <div className="inline-flex overflow-hidden rounded-bar border border-ta-grey-200">
                {(['normal', 'high'] as const).map((p) => (
                  <button key={p} type="button" onClick={() => setPriority(p)}
                    className={clsx('px-3 py-1 capitalize', priority === p ? 'bg-ta-orange font-medium text-white' : 'bg-white text-ta-charcoal hover:bg-ta-grey-100')}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
  /** Approve from the action bar: above the manager limit this becomes an escalation for approval. */
  const approveOrEscalate = () => (overLimit ? open('escalate', MANAGER_APPROVAL_NOTE) : open('approve'));
  return { open, runNow, modal, approveOrEscalate, overLimit, managerLimit };
}

/** The agent's drafted action. Confirm runs it as drafted, Edit opens it for changes. Nothing is sent without Confirm. */
export function SuggestedActionCard({ invoice, onConfirm, onEdit }: {
  invoice: Invoice;
  /** Leave out both handlers for a read-only card (e.g. the manager's full view). */
  onConfirm?: (a: SuggestedActionType, text: string) => void;
  onEdit?: (a: SuggestedActionType, text: string) => void;
}) {
  const s = invoice.suggestedAction;
  const actionable = isActionable(invoice) && !!onConfirm;
  const text = s.draft ? s.draft.body.join('\n\n') : s.action === 'approve' ? '' : s.rationale;
  return (
    <AgentCard
      title={s.draft ? DRAFT_LABEL[s.draft.kind] : 'Agent recommendation'}
      onConfirm={actionable ? () => onConfirm!(s.action, text) : undefined}
      onEdit={actionable && onEdit && s.action !== 'approve' ? () => onEdit(s.action, text) : undefined}
      confirmLabel={s.action === 'override' ? 'Confirm and add comment' : s.action === 'escalate' ? 'Confirm and write to manager' : s.action === 'ask_info' ? 'Confirm: send request and hold' : `Confirm: ${ACTION_LABEL[s.action].toLowerCase()}`}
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
      {!isActionable(invoice) && <p className="mt-2 text-caption text-ta-grey-700">No action needed now: {statusLabel[invoice.status].toLowerCase()}.</p>}
    </AgentCard>
  );
}

export function ActionBar({ invoice, onAction, onApprove, overLimit, managerLimit }: {
  invoice: Invoice; onAction: (a: ActionKey) => void; onApprove?: () => void; overLimit?: boolean; managerLimit?: number;
}) {
  if (invoice.status === 'on_hold' && invoice.hold) {
    const overdue = invoice.hold.followUp && invoice.hold.followUp < TODAY_ISO;
    return (
      <div className="flex items-center justify-between gap-3 border-t border-ta-grey-200 bg-white py-3">
        <div className="text-sm text-ta-grey-700">
          <span className="font-medium text-black">On hold</span> · {invoice.hold.reason} · since {fmtDate(invoice.hold.since)}
          {invoice.hold.followUp && <> · follow up <span className={overdue ? 'font-semibold text-ta-orange-deep' : ''}>{fmtDate(invoice.hold.followUp)}{overdue ? ' (overdue)' : ''}</span></>}
        </div>
        <Button onClick={() => onAction('release')}><PlayCircle size={16} /> Release hold</Button>
      </div>
    );
  }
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
      {overLimit
        ? <Button onClick={onApprove} title={`Above the manager approval limit (USD ${managerLimit?.toLocaleString('en-US')})`}><ArrowUpRight size={16} /> Needs manager approval: escalate</Button>
        : <Button onClick={() => (onApprove ? onApprove() : onAction('approve'))}><CheckCircle2 size={16} /> Approve</Button>}
      <Button variant="secondary" onClick={() => onAction('send_back')}><CornerUpLeft size={16} /> Send back</Button>
      <Button variant="secondary" onClick={() => onAction('override')}><SkipForward size={16} /> Override</Button>
      <Button variant="secondary" onClick={() => onAction('hold')}><PauseCircle size={16} /> Put on hold</Button>
      <Button variant="ghost" onClick={() => onAction('escalate')}><ArrowUpRight size={16} /> Escalate</Button>
    </div>
  );
}
