import { useState } from 'react';
import { agentVerdict } from '../../data/verdicts';
import { CHECK_STAGES } from '../../data/checks';
import { fmtDateTime, fmtMoney } from '../../format';
import { clearedByLabel, statusLabel } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { Invoice } from '../../types';
import { AgentBanner } from '../agent/Agent';
import { AuditTrail } from '../audit/AuditTrail';
import { SourceBadge, StatusChip, Tabs } from '../ui';
import { CheckStageSection } from './CheckStageSection';
import { CommentsPanel } from './CommentsPanel';
import { SuggestedActionCard } from './InvoiceActions';
import { InvoiceImage } from './InvoiceImage';
import { PoBalance, ThreeWayMatch } from './ThreeWayMatch';

type Tab = 'checks' | 'comments' | 'audit';

/**
 * Read-only full analysis of an invoice: agent verdict, invoice image, every check, comments and the audit trail.
 * Used outside the analyst workspace (manager, admin) so nobody has to switch persona to see it. No actions.
 */
export function InvoiceFullView({ invoice, initialTab = 'checks' }: { invoice: Invoice; initialTab?: Tab }) {
  const { suppliers, purchaseOrders, goodsReceipts, contracts } = useStore();
  const [tab, setTab] = useState<Tab>(initialTab);
  const supplier = suppliers.find((s) => s.id === invoice.supplierId);
  const po = purchaseOrders.find((p) => p.id === invoice.poId);
  const grns = goodsReceipts.filter((g) => invoice.grnIds.includes(g.id));
  const contract = contracts.find((c) => c.id === (po?.contractId ?? invoice.contractId));
  const verdict = agentVerdict(invoice);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="id-text text-md">{invoice.invoiceNo}</span>
            <StatusChip status={invoice.status} />
          </div>
          <div className="mt-0.5 text-sm text-ta-grey-700">
            {[supplier?.name, invoice.vessel && `${invoice.vessel} / ${invoice.voyage || 'voyage missing'}`, invoice.route ?? invoice.port, `PO ${invoice.poId}`, `received ${fmtDateTime(invoice.receivedAt)}`].filter(Boolean).join(' · ')}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <SourceBadge source={invoice.source} />
          <span className="num font-display text-md font-medium">{fmtMoney(invoice.amount, invoice.currency, 2)}</span>
        </div>
      </div>
      <AgentBanner className="mb-4" headline={verdict.headline} narration={verdict.narration} evidence={verdict.evidence} />
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-6">
        <div className="col-span-5 min-h-0 overflow-y-auto rounded-card border border-ta-grey-150 bg-white p-4">
          <InvoiceImage invoice={invoice} supplier={supplier} />
        </div>
        <div className="col-span-7 flex min-h-0 flex-col">
          <Tabs<Tab>
            tabs={[{ key: 'checks', label: 'Checks' }, { key: 'comments', label: 'Comments', count: invoice.comments.length }, { key: 'audit', label: 'Audit trail' }]}
            active={tab}
            onChange={setTab}
          />
          <div className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
            {tab === 'checks' && (
              <>
                <SuggestedActionCard invoice={invoice} />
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
              </>
            )}
            {tab === 'comments' && <CommentsPanel invoice={invoice} readOnly />}
            {tab === 'audit' && <AuditTrail invoice={invoice} />}
          </div>
          <div className="mt-2 border-t border-ta-grey-150 pt-2 text-sm text-ta-grey-700">
            Read-only view. Status: <span className="font-medium text-black">{statusLabel[invoice.status]}</span>
            {invoice.status === 'payables_queue' ? ` · cleared by ${clearedByLabel(invoice)}` : ''}.
          </div>
        </div>
      </div>
    </div>
  );
}
