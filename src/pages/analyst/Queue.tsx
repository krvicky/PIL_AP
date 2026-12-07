import { useNavigate, useSearchParams } from 'react-router-dom';
import { AgentBanner, AgentGlyph } from '../../components/agent/Agent';
import type { Column } from '../../components/ui';
import { CheckChip, DataTable, PageHeader, SourceBadge, Tabs } from '../../components/ui';
import { CHECK_STAGES, stageOutcome } from '../../data/checks';
import { agentVerdict } from '../../data/verdicts';
import { fmtDate, fmtMoney } from '../../format';
import { clearedByLabel, countByStatus, heroFirst, isOpenPayable, QUEUE_TABS, queueCount, type QueueTab } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { Invoice } from '../../types';

export function Queue() {
  const invoices = useStore((s) => s.invoices);
  const suppliers = useStore((s) => s.suppliers);
  const lastVisit = useStore((s) => s.analystLastVisit);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as QueueTab) || 'needs_action';
  const rows = invoices
    .filter((i) => (tab === 'payables_queue' ? isOpenPayable(i) : i.status === tab))
    .sort(heroFirst);
  const processing = countByStatus(invoices, 'processing');
  const touchless = invoices.filter((i) => i.clearedBy === 'agents' && i.clearedAt && i.clearedAt > lastVisit).length;
  const needAction = countByStatus(invoices, 'needs_action');

  return (
    <div>
      <PageHeader
        title="Invoice queue"
        subtitle={processing ? `${processing} more invoice${processing > 1 ? 's are' : ' is'} still with the agents.` : 'All invoices have been checked by the agents.'}
      />
      <AgentBanner slim className="mb-4"
        headline={`${touchless} invoice${touchless === 1 ? '' : 's'} cleared without human touch since your last visit, ${needAction} need${needAction === 1 ? 's' : ''} your action`} />
      <Tabs
        tabs={QUEUE_TABS.map((t) => ({ ...t, count: queueCount(invoices, t.key) }))}
        active={tab}
        onChange={(k) => setParams({ tab: k })}
      />
      <div className="mt-4">
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/analyst/invoice/${r.id}`)}
          empty="No invoices in this tab."
          columns={[
            { key: 'no', header: 'Invoice no', render: (r) => <><span className="id-text">{r.invoiceNo}</span><div className="mt-0.5"><SourceBadge source={r.source} /></div></> },
            {
              key: 'sup', header: 'Supplier · vessel / voyage', render: (r) => (
                <>
                  {suppliers.find((s) => s.id === r.supplierId)?.name}
                  <div className="text-caption text-ta-grey-700">
                    {r.vessel ? `${r.vessel} / ${r.voyage || 'voyage missing'}` : 'Depot service'} · {r.route ?? r.port}
                  </div>
                </>
              ),
            },
            {
              key: 'checks', header: 'Checks', render: (r) => (
                <div className="flex flex-wrap gap-1">{CHECK_STAGES.map((st) => <CheckChip key={st} stage={st} outcome={stageOutcome(r.checks[st])} />)}</div>
              ),
            },
            {
              key: 'verdict', header: 'Agent verdict', className: 'max-w-[260px]', render: (r) => (
                <span className="flex items-start gap-1.5 text-sm"><span className="mt-0.5"><AgentGlyph size={13} /></span>{agentVerdict(r).short}</span>
              ),
            },
            { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoney(r.amount, r.currency, 2) },
            ...(tab === 'payables_queue'
              ? [{ key: 'cleared', header: 'Cleared by', render: (r: Invoice) => <span className="text-sm">{clearedByLabel(r)}</span> } as Column<Invoice>]
              : []),
            { key: 'recv', header: 'Received', className: 'whitespace-nowrap', render: (r) => fmtDate(r.receivedAt) },
          ]}
        />
      </div>
    </div>
  );
}
