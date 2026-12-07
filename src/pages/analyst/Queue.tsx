import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckChip, DataTable, PageHeader, SourceBadge, Tabs } from '../../components/ui';
import { CHECK_STAGES, stageOutcome } from '../../data/checks';
import { fmtDate, fmtMoney } from '../../format';
import { CLEARED_BY_LABEL, countByStatus, heroFirst, QUEUE_TABS, type QueueTab } from '../../store/selectors';
import type { Invoice } from '../../types';
import type { Column } from '../../components/ui';
import { useStore } from '../../store/useStore';

export function Queue() {
  const invoices = useStore((s) => s.invoices);
  const suppliers = useStore((s) => s.suppliers);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as QueueTab) || 'needs_action';
  const rows = invoices
    .filter((i) => i.status === tab)
    .sort(heroFirst);
  const processing = countByStatus(invoices, 'processing');

  return (
    <div>
      <PageHeader
        title="Invoice queue"
        subtitle={processing ? `${processing} more invoice${processing > 1 ? 's are' : ' is'} still with the agents.` : 'All invoices have been checked by the agents.'}
      />
      <Tabs
        tabs={QUEUE_TABS.map((t) => ({ ...t, count: countByStatus(invoices, t.key) }))}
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
            { key: 'no', header: 'Invoice no', render: (r) => <b>{r.invoiceNo}</b> },
            { key: 'sup', header: 'Supplier', render: (r) => suppliers.find((s) => s.id === r.supplierId)?.name },
            { key: 'vv', header: 'Vessel / voyage', render: (r) => <>{r.vessel || <span className="text-ta-grey-600">Not applicable</span>}<div className="text-[12px] text-ta-grey-700">{r.vessel ? r.voyage || 'Voyage missing' : 'Depot service'} · {r.route ?? r.port}</div></> },
            { key: 'src', header: 'Source', render: (r) => <SourceBadge source={r.source} /> },
            {
              key: 'checks', header: 'Checks', render: (r) => (
                <div className="flex gap-1">{CHECK_STAGES.map((st) => <CheckChip key={st} stage={st} outcome={stageOutcome(r.checks[st])} />)}</div>
              ),
            },
            { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoney(r.amount, r.currency, 2) },
            ...(tab === 'payment_queue' ? [{ key: 'cleared', header: 'Cleared by', render: (r: Invoice) => (r.clearedBy ? <span className="text-[13px]">{CLEARED_BY_LABEL[r.clearedBy]}</span> : '—') } as Column<Invoice>] : []),
            { key: 'recv', header: 'Received', render: (r) => fmtDate(r.receivedAt) },
          ]}
        />
      </div>
    </div>
  );
}
