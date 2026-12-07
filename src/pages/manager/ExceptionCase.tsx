import { ArrowLeft, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DocLink } from '../../components/documents/DocumentModal';
import { ContractDocument, PurchaseOrderDocument, ReceiptDocument } from '../../components/documents/Documents';
import { InvoiceImage } from '../../components/invoice/InvoiceImage';
import { PoBalance } from '../../components/invoice/ThreeWayMatch';
import { Button, Card, Field, HeaderBar, OutcomeChip, PageHeader, Panel, Tabs, TextArea } from '../../components/ui';
import { CHECK_STAGES, stageLabel, stageOutcome } from '../../data/checks';
import { fmtDate, fmtDateTime, fmtMoney } from '../../format';
import { useStore } from '../../store/useStore';
import type { Case, CaseDecision } from '../../types';

type DocTab = 'invoice' | 'po' | 'grn' | 'contract';
const DECISION_LABEL: Record<CaseDecision, string> = { approve: 'Approve', reject: 'Reject', request_info: 'Request info' };

export function ExceptionCase() {
  const { id } = useParams();
  const c = useStore((s) => s.cases.find((x) => x.id === id));
  if (!c) return <PageHeader title="Case not found" back={<BackLink />} />;
  return <CaseView c={c} />;
}

function CaseView({ c }: { c: Case }) {
  const { invoices, suppliers, purchaseOrders, goodsReceipts, contracts, managerDecide } = useStore();
  const [tab, setTab] = useState<DocTab>('invoice');
  const [note, setNote] = useState('');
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
          <Card title={<span className="flex items-center gap-2"><Sparkles size={16} className="text-ta-orange" /> What happened</span>}>
            <ul className="ml-4 list-disc space-y-1 text-[15px]">
              {c.narrative.map((n, i) => <li key={i}>{n}</li>)}
            </ul>
          </Card>

          <div>
            <Tabs<DocTab>
              tabs={[{ key: 'invoice', label: 'Invoice' }, { key: 'po', label: 'PO' }, { key: 'grn', label: 'GRN', count: grns.length }, { key: 'contract', label: 'Contract' }]}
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
                    <Link to={`/analyst/invoice/${invoice.id}`} className="inline-block pt-1 text-[13px] font-bold text-ta-orange hover:underline">Open full analyst view</Link>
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
              {tab === 'contract' && contract && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="max-h-[460px] overflow-y-auto rounded-card bg-ta-grey-100 p-3"><ContractDocument contract={contract} supplier={supplier} /></div>
                  <Panel className="self-start p-4 text-[14px]">
                    <Link to={`/admin/contracts/${contract.id}`} className="font-bold hover:text-ta-orange">{contract.id} · {contract.serviceType}</Link>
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
          <div className="rounded-card border border-ta-grey-300 bg-ta-hitl p-4">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-ta-orange" />
              <span className="font-display text-[15px] font-medium">Recommendation</span>
              <span className="rounded-[2px] border border-ta-charcoal bg-white px-1.5 font-diagram text-[11px]">Draft · you decide</span>
            </div>
            <div className="mt-2 font-bold">{DECISION_LABEL[c.recommendation.action]}</div>
            <p className="text-[14px]">{c.recommendation.rationale}</p>
          </div>

          <div>
            <HeaderBar tier="tertiary" className="mb-3">Similar past cases</HeaderBar>
            {(['same', 'other'] as const).map((scope) => {
              const list = c.similarCases.filter((s) => s.scope === scope);
              return (
                <div key={scope} className="mb-3">
                  <div className="mb-1 text-[13px] font-bold text-ta-charcoal">{scope === 'same' ? 'Same supplier' : 'Other suppliers'}</div>
                  {list.length === 0 && (
                    <div className="rounded-card border border-dashed border-ta-grey-300 p-3 text-[13px] text-ta-grey-700">
                      {scope === 'same' ? 'No similar cases for this supplier.' : 'No similar cases from other suppliers.'}
                    </div>
                  )}
                  {list.map((s) => (
                    <div key={s.id} className="mb-2 rounded-card bg-ta-grey-100 p-3 text-[13px]">
                      <div className="flex justify-between"><b>{s.invoiceNo}</b><span className="text-ta-grey-700">{fmtDate(s.resolvedOn)}</span></div>
                      {scope === 'other' && <div className="text-ta-grey-700">{s.supplierName}</div>}
                      <div>{s.summary}</div>
                      <div className="mt-1 rounded-bar bg-ta-grey-150 px-2 py-1">Resolved: {s.resolution}</div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <Panel className="p-4">
            {c.decision ? (
              <div>
                <div className="font-display text-[15px] font-medium">Decision: {DECISION_LABEL[c.decision.outcome]}</div>
                <div className="text-[13px] text-ta-grey-700">{c.decision.by} · {fmtDateTime(c.decision.at)}</div>
                {c.decision.note && <p className="mt-2 text-[14px]">{c.decision.note}</p>}
              </div>
            ) : (
              <>
                <Field label="Decision note"><TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why you decided this" /></Field>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => managerDecide(c.id, 'approve', note)}>Approve</Button>
                  <Button variant="destructive" onClick={() => managerDecide(c.id, 'reject', note)}>Reject</Button>
                  <Button variant="secondary" onClick={() => managerDecide(c.id, 'request_info', note)}>Request info</Button>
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
    <Link to="/manager/exceptions" className="mb-2 inline-flex items-center gap-1 text-[13px] text-ta-charcoal hover:text-ta-orange">
      <ArrowLeft size={14} /> Exceptions
    </Link>
  );
}
