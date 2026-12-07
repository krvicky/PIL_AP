import { ArrowLeft, Maximize2 } from 'lucide-react';
import { useEffect } from 'react';
import { useInvoiceViewer } from '../../store/useInvoiceViewer';
import { AgentBanner, AgentCard } from '../../components/agent/Agent';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AuditTrail } from '../../components/audit/AuditTrail';
import { DocLink } from '../../components/documents/DocumentModal';
import { ContractDocument, PurchaseOrderDocument, ReceiptDocument } from '../../components/documents/Documents';
import { InvoiceImage } from '../../components/invoice/InvoiceImage';
import { PoBalance } from '../../components/invoice/ThreeWayMatch';
import { Button, Chip, Dot, Field, HeaderBar, OutcomeChip, PageHeader, Panel, Tabs, TextArea } from '../../components/ui';
import { CHECK_STAGES, stageLabel, stageOutcome } from '../../data/checks';
import { fmtDate, fmtDateTime, fmtMoney } from '../../format';
import { useStore } from '../../store/useStore';
import type { Case, CaseDecision } from '../../types';

type DocTab = 'invoice' | 'po' | 'grn' | 'contract' | 'audit';
const DECISION_LABEL: Record<CaseDecision, string> = { approve: 'Approve', reject: 'Reject', request_info: 'Request info' };

export function ExceptionCase() {
  const { id } = useParams();
  const c = useStore((s) => s.cases.find((x) => x.id === id));
  if (!c) return <PageHeader title="Case not found" back={<BackLink />} />;
  return <CaseView c={c} />;
}

function CaseView({ c }: { c: Case }) {
  const { invoices, suppliers, purchaseOrders, goodsReceipts, contracts, managerDecide, replyToCase } = useStore();
  const [tab, setTab] = useState<DocTab>('invoice');
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState(false);
  const [reply, setReply] = useState('');
  const openFull = useInvoiceViewer((s) => s.open);
  // Deep link: ?view=full opens the full analysis straight away.
  const [params] = useSearchParams();
  useEffect(() => { if (params.get('view') === 'full' && c.invoiceId) openFull(c.invoiceId); }, [params, c.invoiceId, openFull]);
  const analystNote = [...c.thread].reverse().find((m) => m.role === 'analyst');
  const decide = (outcome: CaseDecision) => {
    // A note is required to reject or to ask for more information.
    if ((outcome === 'reject' || outcome === 'request_info') && !note.trim()) { setNoteError(true); return; }
    setNoteError(false);
    managerDecide(c.id, outcome, note);
    setNote('');
  };
  const invoice = invoices.find((i) => i.id === c.invoiceId);
  const supplier = suppliers.find((s) => s.id === invoice?.supplierId);
  const po = purchaseOrders.find((p) => p.id === invoice?.poId);
  const grns = goodsReceipts.filter((g) => invoice?.grnIds.includes(g.id));
  const contract = contracts.find((k) => k.id === (po?.contractId ?? invoice?.contractId));

  return (
    <div>
      <PageHeader
        back={<BackLink />}
        title={`${c.id} · ${c.category}`}
        subtitle={`${supplier?.name} · ${invoice?.invoiceNo} · ${invoice ? fmtMoney(invoice.amount, invoice.currency, 2) : ''} · escalated by ${c.escalatedBy}, ${fmtDateTime(c.escalatedAt)}`}
      />
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-8 space-y-5">
          {analystNote && (
            <div className="rounded-card border border-ta-yellow bg-ta-hitl px-4 py-3">
              <div className="flex items-center gap-2 text-caption text-ta-grey-700">
                <span className="font-medium text-black">Note from {analystNote.by}</span> · {fmtDateTime(analystNote.at)}
                {c.priority === 'high' && <Chip><Dot className="bg-ta-orange-deep" />High priority</Chip>}
              </div>
              <p className="mt-1 text-md">“{analystNote.text}”</p>
            </div>
          )}
          <AgentBanner headline={c.headline} narration={c.narrative} evidence={invoice?.verdict?.evidence} />

          <div>
            <Tabs<DocTab>
              tabs={[{ key: 'invoice', label: 'Invoice' }, { key: 'po', label: 'PO' }, { key: 'grn', label: 'GRN', count: grns.length }, { key: 'contract', label: 'Contract' }, { key: 'audit', label: 'Audit trail' }]}
              active={tab}
              onChange={setTab}
            />
            <div className="mt-4">
              {tab === 'invoice' && invoice && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="max-h-[460px] overflow-y-auto rounded-card bg-ta-grey-100 p-3"><InvoiceImage invoice={invoice} supplier={supplier} /></div>
                  <div className="space-y-2">
                    {CHECK_STAGES.map((st) => (
                      <div key={st} className="flex items-center justify-between rounded-card border border-ta-grey-200 px-3 py-2">
                        <span>{stageLabel[st]}</span><OutcomeChip outcome={stageOutcome(invoice.checks[st])} />
                      </div>
                    ))}
                    <Button size="sm" variant="secondary" className="mt-1" onClick={() => openFull(invoice.id)}><Maximize2 size={14} /> View full analysis</Button>
                  </div>
                </div>
              )}
              {tab === 'po' && po && invoice && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="max-h-[460px] overflow-y-auto rounded-card bg-ta-grey-100 p-3"><PurchaseOrderDocument po={po} supplier={supplier} /></div>
                  <Panel className="self-start p-4"><PoBalance po={po} invoice={invoice} /></Panel>
                </div>
              )}
              {tab === 'grn' && (
                grns.length
                  ? <div className="max-h-[460px] space-y-3 overflow-y-auto rounded-card bg-ta-grey-100 p-3">{grns.map((g) => <ReceiptDocument key={g.id} grn={g} supplier={supplier} />)}</div>
                  : <p className="text-ta-grey-700">No GRN / service confirmation linked.</p>
              )}
              {tab === 'audit' && invoice && <AuditTrail invoice={invoice} />}
              {tab === 'contract' && contract && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="max-h-[460px] overflow-y-auto rounded-card bg-ta-grey-100 p-3"><ContractDocument contract={contract} supplier={supplier} /></div>
                  <Panel className="self-start p-4 text-base">
                    <DocLink doc={{ kind: 'contract', id: contract.id }}>{contract.id} · {contract.serviceType}</DocLink>
                    <div className="mb-2 text-ta-grey-700">{fmtDate(contract.validFrom)} – {fmtDate(contract.validTo)}</div>
                    {[...contract.amendments, ...contract.tempRateApprovals].length === 0 && <div className="text-ta-grey-700">No amendments or time-bound approvals.</div>}
                    {contract.amendments.map((a) => (
                      <div key={a.id}><DocLink doc={{ kind: a.docType === 'email' ? 'approval_email' : 'addendum', id: a.id }}>{a.docRef}</DocLink></div>
                    ))}
                    {contract.tempRateApprovals.map((t) => (
                      <div key={t.id}><DocLink doc={{ kind: 'approval_email', id: t.id }}>{t.docRef}</DocLink></div>
                    ))}
                  </Panel>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-span-4 space-y-5">
          <AgentCard
            title="Agent recommendation"
            onConfirm={c.decision ? undefined : () => managerDecide(c.id, c.recommendation.action, c.recommendation.rationale)}
            onEdit={c.decision ? undefined : () => setNote(c.recommendation.rationale)}
            confirmLabel={`Confirm: ${DECISION_LABEL[c.recommendation.action].toLowerCase()}`}
          >
            <div className="font-semibold">{DECISION_LABEL[c.recommendation.action]}</div>
            <p className="text-base">{c.recommendation.rationale}</p>
          </AgentCard>

          <div>
            <HeaderBar tier="tertiary" className="mb-3">Similar past cases</HeaderBar>
            {(['same', 'other'] as const).map((scope) => {
              const list = c.similarCases.filter((s) => s.scope === scope);
              return (
                <div key={scope} className="mb-3">
                  <div className="mb-1 text-sm font-semibold text-ta-charcoal">{scope === 'same' ? 'Same supplier' : 'Other suppliers'}</div>
                  {list.length === 0 && (
                    <div className="rounded-card border border-dashed border-ta-grey-300 p-3 text-sm text-ta-grey-700">
                      {scope === 'same' ? 'No similar cases for this supplier.' : 'No similar cases from other suppliers.'}
                    </div>
                  )}
                  {list.map((s) => (
                    <AgentCard key={s.id} className="mb-2" title={<span className="flex flex-1 justify-between"><span className="id-text">{s.invoiceNo}</span><span className="font-normal">{fmtDate(s.resolvedOn)}</span></span>}>
                      <div className="text-sm">
                        {scope === 'other' && <div className="text-ta-grey-700">{s.supplierName}</div>}
                        <div>{s.summary}</div>
                        <div className="mt-1 font-medium">Resolved: {s.resolution}</div>
                      </div>
                    </AgentCard>
                  ))}
                </div>
              );
            })}
          </div>

          <Panel className="p-4">
            <div className="mb-2 font-display text-base font-medium">Messages</div>
            {c.thread.length === 0 && <p className="text-sm text-ta-grey-700">No messages yet. This case was escalated by an agent.</p>}
            <ul className="space-y-2">
              {c.thread.map((m) => (
                <li key={m.id} className={`rounded-card border px-3 py-2 ${m.role === 'analyst' ? 'border-ta-yellow bg-ta-hitl' : 'border-ta-grey-150 bg-ta-grey-50'}`}>
                  <div className="text-caption text-ta-grey-700"><span className="font-medium text-black">{m.by}</span> · {m.role} · {fmtDateTime(m.at)}</div>
                  <div className="text-sm">{m.text}</div>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <TextArea rows={2} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply to the analyst" />
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="secondary" disabled={!reply.trim()} onClick={() => { replyToCase(c.id, reply); setReply(''); }}>Send reply</Button>
              </div>
            </div>
          </Panel>

          <Panel className="p-4">
            {c.decision ? (
              <div>
                <div className="font-display text-base font-medium">Decision: {DECISION_LABEL[c.decision.outcome]}</div>
                <div className="text-sm text-ta-grey-700">{c.decision.by} · {fmtDateTime(c.decision.at)}</div>
                {c.decision.note && <p className="mt-2 text-base">{c.decision.note}</p>}
              </div>
            ) : (
              <>
                <Field label="Decision note" hint="Required to reject or to request more information. Request info sends it to the analyst."
                  error={noteError ? 'Add a note to reject or to request more information.' : undefined}>
                  <TextArea value={note} onChange={(e) => { setNote(e.target.value); setNoteError(false); }} placeholder="Why you decided this" />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => decide('approve')}>Approve</Button>
                  <Button variant="destructive" onClick={() => decide('reject')}>Reject</Button>
                  <Button variant="secondary" onClick={() => decide('request_info')}>Request info</Button>
                </div>
              </>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/manager/exceptions" className="mb-2 inline-flex items-center gap-1 text-sm text-ta-charcoal hover:text-ta-orange">
      <ArrowLeft size={14} /> Exceptions
    </Link>
  );
}
