import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AgentBanner } from '../../components/agent/Agent';
import { CheckStageSection } from '../../components/invoice/CheckStageSection';
import { ActionBar, SuggestedActionCard, useInvoiceActions } from '../../components/invoice/InvoiceActions';
import { InvoiceImage } from '../../components/invoice/InvoiceImage';
import { PoBalance, ThreeWayMatch } from '../../components/invoice/ThreeWayMatch';
import { PageHeader, SourceBadge, StatusChip } from '../../components/ui';
import { CHECK_STAGES } from '../../data/checks';
import { agentVerdict } from '../../data/verdicts';
import { fmtDate, fmtDateTime, fmtMoney } from '../../format';
import { useStore } from '../../store/useStore';
import type { Invoice } from '../../types';

export function InvoiceDetail() {
  const { id } = useParams();
  const invoice = useStore((s) => s.invoices.find((i) => i.id === id));
  if (!invoice) return <PageHeader title="Invoice not found" back={<BackLink />} />;
  return <InvoiceDetailView invoice={invoice} />;
}

function InvoiceDetailView({ invoice }: { invoice: Invoice }) {
  const { suppliers, purchaseOrders, goodsReceipts, contracts } = useStore();
  const supplier = suppliers.find((s) => s.id === invoice.supplierId);
  const po = purchaseOrders.find((p) => p.id === invoice.poId);
  const grns = goodsReceipts.filter((g) => invoice.grnIds.includes(g.id));
  const contract = contracts.find((c) => c.id === (po?.contractId ?? invoice.contractId));
  const { open, runNow, modal } = useInvoiceActions(invoice);
  const verdict = agentVerdict(invoice);

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        back={<BackLink />}
        title={<span className="flex items-center gap-3">{invoice.invoiceNo} <StatusChip status={invoice.status} /></span>}
        subtitle={[supplier?.name, invoice.vessel && `${invoice.vessel} / ${invoice.voyage || "voyage missing"}`, invoice.route ?? invoice.port, `PO ${invoice.poId}`, `received ${fmtDateTime(invoice.receivedAt)}`].filter(Boolean).join(" · ")}
        actions={<><SourceBadge source={invoice.source} /><span className="num font-display text-md font-medium">{fmtMoney(invoice.amount, invoice.currency, 2)}</span></>}
      />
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
          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            <SuggestedActionCard invoice={invoice} onConfirm={runNow} onEdit={open} />
            {CHECK_STAGES.map((st) => (
              <CheckStageSection key={st} stage={st} checks={invoice.checks[st]}>
                {st === 'threeWay' && (
                  <>
                    <ThreeWayMatch invoice={invoice} po={po} grns={grns} contract={contract} />
                    {po && <PoBalance po={po} invoice={invoice} />}
                  </>
                )}
              </CheckStageSection>
            ))}
            {invoice.comments.length > 0 && (
              <div className="rounded-card border border-ta-grey-200 p-3 text-sm">
                <div className="mb-1 font-semibold">Notes</div>
                {invoice.comments.map((c, i) => (
                  <div key={i}><span className="text-ta-grey-700">{fmtDate(c.at)} · {c.by}:</span> {c.text}</div>
                ))}
              </div>
            )}
          </div>
          <ActionBar invoice={invoice} onAction={(a) => open(a)} />
        </div>
      </div>
      {modal}
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/analyst/queue" className="mb-2 inline-flex items-center gap-1 text-sm text-ta-charcoal hover:text-ta-orange">
      <ArrowLeft size={14} /> Invoice queue
    </Link>
  );
}
