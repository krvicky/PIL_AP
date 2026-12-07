import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { AgentBanner } from '../../components/agent/Agent';
import { AuditTrail } from '../../components/audit/AuditTrail';
import { CheckStageSection } from '../../components/invoice/CheckStageSection';
import { CommentsPanel } from '../../components/invoice/CommentsPanel';
import { ActionBar, SuggestedActionCard, useInvoiceActions } from '../../components/invoice/InvoiceActions';
import { InvoiceImage } from '../../components/invoice/InvoiceImage';
import { PoBalance, ThreeWayMatch } from '../../components/invoice/ThreeWayMatch';
import { Button, PageHeader, SourceBadge, StatusChip, Tabs } from '../../components/ui';
import { CHECK_STAGES } from '../../data/checks';
import { agentVerdict } from '../../data/verdicts';
import { fmtDateTime, fmtMoney } from '../../format';
import { useStore } from '../../store/useStore';
import type { Invoice } from '../../types';

export function InvoiceDetail() {
  const { id } = useParams();
  const invoice = useStore((s) => s.invoices.find((i) => i.id === id));
  if (!invoice) return <PageHeader title="Invoice not found" back={<BackLink />} />;
  return <InvoiceDetailView invoice={invoice} />;
}

function InvoiceDetailView({ invoice }: { invoice: Invoice }) {
  const { suppliers, purchaseOrders, goodsReceipts, contracts, cases } = useStore();
  const [params] = useSearchParams();
  const initial = params.get('view');
  const [tab, setTab] = useState<'checks' | 'comments' | 'audit'>(initial === 'audit' || initial === 'comments' ? initial : 'checks');
  const kase = cases.find((c) => c.invoiceId === invoice.id);
  const askedForInfo = kase?.decision?.outcome === 'request_info' && invoice.status === 'needs_action';
  const supplier = suppliers.find((s) => s.id === invoice.supplierId);
  const po = purchaseOrders.find((p) => p.id === invoice.poId);
  const grns = goodsReceipts.filter((g) => invoice.grnIds.includes(g.id));
  const contract = contracts.find((c) => c.id === (po?.contractId ?? invoice.contractId));
  const { open, runNow, modal, approveOrEscalate, overLimit, managerLimit } = useInvoiceActions(invoice);
  const verdict = agentVerdict(invoice);

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        back={<BackLink />}
        title={<span className="flex items-center gap-3">{invoice.invoiceNo} <StatusChip status={invoice.status} /></span>}
        subtitle={[supplier?.name, invoice.vessel && `${invoice.vessel} / ${invoice.voyage || "voyage missing"}`, invoice.route ?? invoice.port, `PO ${invoice.poId}`, `received ${fmtDateTime(invoice.receivedAt)}`].filter(Boolean).join(" · ")}
        actions={<><SourceBadge source={invoice.source} /><span className="num font-display text-md font-medium">{fmtMoney(invoice.amount, invoice.currency, 2)}</span></>}
      />
      {askedForInfo && kase && (
        <div className="mb-3 flex items-start justify-between gap-4 rounded-card border border-ta-yellow bg-ta-hitl px-4 py-3">
          <div>
            <div className="text-base font-medium">{kase.decision!.by} asked for more information on {kase.id}</div>
            <p className="text-base">“{kase.decision!.note}”</p>
          </div>
          <Button size="sm" variant="secondary" className="shrink-0 bg-white" onClick={() => open('escalate')}>Reply and re-escalate</Button>
        </div>
      )}
      <AgentBanner className="mb-4" headline={verdict.headline} narration={verdict.narration} evidence={verdict.evidence} />
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6">
        {/* Left: invoice image */}
        <div className="col-span-5 overflow-y-auto rounded-card border border-ta-grey-150 bg-white p-4 shadow-card">
          <InvoiceImage invoice={invoice} supplier={supplier} />
          {invoice.manualUpload && (
            <div className="mt-3 rounded-card bg-ta-grey-50 p-3 text-sm">
              <b>Manual upload</b> · file {invoice.manualUpload.fileName} · proof {invoice.manualUpload.proofFileName}
              <div className="text-ta-grey-700">Reason: {invoice.manualUpload.reason}</div>
            </div>
          )}
        </div>

        {/* Right: checks + actions */}
        <div className="col-span-7 flex min-h-0 flex-col">
          <Tabs<typeof tab>
            tabs={[{ key: 'checks', label: 'Checks' }, { key: 'comments', label: 'Comments', count: invoice.comments.length }, { key: 'audit', label: 'Audit trail' }]}
            active={tab}
            onChange={setTab}
          />
          {tab === 'comments' && <div className="mt-3 flex-1 overflow-y-auto pr-1"><CommentsPanel invoice={invoice} /></div>}
          {tab === 'audit' && <div className="mt-3 flex-1 overflow-y-auto pr-1"><AuditTrail invoice={invoice} /></div>}
          <div className={tab === 'checks' ? 'mt-3 flex-1 space-y-3 overflow-y-auto pr-1' : 'hidden'}>
            <SuggestedActionCard invoice={invoice} onConfirm={runNow} onEdit={open} />
            {CHECK_STAGES.map((st) => (
              <CheckStageSection key={st} stage={st} checks={invoice.checks[st]} amount={invoice.amount}>
                {st === 'threeWay' && (
                  <>
                    <ThreeWayMatch invoice={invoice} po={po} grns={grns} contract={contract} />
                    {po && <PoBalance po={po} invoice={invoice} />}
                  </>
                )}
              </CheckStageSection>
            ))}
          </div>
          <ActionBar invoice={invoice} onAction={(a) => open(a)} onApprove={approveOrEscalate} overLimit={overLimit} managerLimit={managerLimit} />
        </div>
      </div>
      {modal}
    </div>
  );
}

/** Back to the page the invoice was opened from (Invoice queue by default). */
function BackLink() {
  const state = useLocation().state as { from?: string; label?: string } | null;
  return (
    <Link to={state?.from ?? '/analyst/queue'} className="mb-2 inline-flex items-center gap-1 text-sm text-ta-charcoal hover:text-ta-orange">
      <ArrowLeft size={14} /> {state?.label ?? 'Invoice queue'}
    </Link>
  );
}
