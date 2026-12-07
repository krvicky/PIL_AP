import { MessageSquare } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AgentBanner, AgentGlyph } from '../../components/agent/Agent';
import type { Column } from '../../components/ui';
import { AgeCell, CheckChip, Chip, DataTable, Dot, PageHeader, SourceBadge, Tabs } from '../../components/ui';
import { appNow, TODAY_ISO } from '../../data/clock';
import { CHECK_STAGES, stageOutcome } from '../../data/checks';
import { agentVerdict } from '../../data/verdicts';
import { fmtDate, fmtMoney } from '../../format';
import { clearedByLabel, countByStatus, heroFirst, isOpenPayable, QUEUE_TABS, queueCount, type QueueTab } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { Invoice } from '../../types';

const msSince = (iso?: string) => Math.max(0, new Date(appNow()).getTime() - new Date(iso ?? appNow()).getTime());
const followUpOverdue = (i: Invoice) => !!i.hold?.followUp && i.hold.followUp < TODAY_ISO;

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

  const invoiceCol: Column<Invoice> = { key: 'no', header: 'Invoice no', render: (r) => <><span className="id-text">{r.invoiceNo}</span><div className="mt-0.5"><SourceBadge source={r.source} /></div></> };
  const supplierCol: Column<Invoice> = {
    key: 'sup', header: 'Supplier · vessel / voyage', render: (r) => (
      <>
        {suppliers.find((s) => s.id === r.supplierId)?.name}
        <div className="text-caption text-ta-grey-700">
          {r.vessel ? `${r.vessel} / ${r.voyage || 'voyage missing'}` : 'Depot service'} · {r.route ?? r.port}
        </div>
      </>
    ),
  };
  const amountCol: Column<Invoice> = { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoney(r.amount, r.currency, 2) };
  const ageCols: Column<Invoice>[] = [
    { key: 'age', header: 'Age', render: (r) => <AgeCell ms={msSince(r.receivedAt)} sub={fmtDate(r.receivedAt)} /> },
    { key: 'inq', header: 'In this queue', render: (r) => <AgeCell ms={msSince(r.statusSince ?? r.receivedAt)} /> },
    {
      key: 'com', header: <MessageSquare size={14} aria-label="Comments" />, align: 'center', render: (r) => (
        <span className={`inline-flex items-center gap-1 text-sm ${r.comments.length ? 'text-black' : 'text-ta-grey-500'}`} title={`${r.comments.length} comments`}>
          <MessageSquare size={13} /> {r.comments.length}
        </span>
      ),
    },
  ];

  const columns: Column<Invoice>[] = tab === 'on_hold'
    ? [
      { key: 'no', header: 'Invoice no', render: (r) => <span className="id-text">{r.invoiceNo}</span> },
      { key: 'sup', header: 'Supplier', render: (r) => suppliers.find((s) => s.id === r.supplierId)?.name },
      {
        key: 'reason', header: 'Reason', className: 'max-w-[240px]', render: (r) => (
          <>
            <div className="text-sm font-medium">{r.hold?.reason}</div>
            <div className="truncate text-caption text-ta-grey-700" title={r.hold?.comment}>{r.hold?.comment}</div>
          </>
        ),
      },
      { key: 'since', header: 'Held since', className: 'whitespace-nowrap', render: (r) => (r.hold ? fmtDate(r.hold.since) : '—') },
      { key: 'days', header: 'Days on hold', align: 'right', render: (r) => (r.hold ? Math.floor(msSince(r.hold.since) / 86_400_000) : '—') },
      {
        key: 'fu', header: 'Follow-up', className: 'whitespace-nowrap', render: (r) => (!r.hold?.followUp ? '—' : followUpOverdue(r)
          ? <Chip><Dot className="bg-ta-orange-deep" />{fmtDate(r.hold.followUp)} · overdue</Chip>
          : fmtDate(r.hold.followUp)),
      },
      { key: 'age', header: 'Age', render: (r) => <AgeCell ms={msSince(r.receivedAt)} /> },
      ...ageCols.slice(1),
    ]
    : [
      invoiceCol,
      supplierCol,
      {
        key: 'checks', header: 'Checks', render: (r) => (
          <div className="flex flex-wrap gap-1">{CHECK_STAGES.map((st) => <CheckChip key={st} stage={st} outcome={stageOutcome(r.checks[st])} />)}</div>
        ),
      },
      {
        key: 'verdict', header: 'Agent verdict', className: 'max-w-[240px]', render: (r) => (
          <span className="flex items-start gap-1.5 text-sm"><span className="mt-0.5"><AgentGlyph size={13} /></span>{agentVerdict(r).short}</span>
        ),
      },
      amountCol,
      ...(tab === 'payables_queue' ? [{ key: 'cleared', header: 'Cleared by', render: (r: Invoice) => <span className="text-sm">{clearedByLabel(r)}</span> }] : []),
      ...ageCols,
    ];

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
          // Past follow-up date: a left border marker instead of full-row colouring.
          rowClassName={(r) => (tab === 'on_hold' && followUpOverdue(r) ? 'shadow-[inset_3px_0_0_#FE5304]' : undefined)}
          empty="No invoices in this tab."
          columns={columns}
        />
      </div>
      <p className="mt-2 text-caption text-ta-grey-600">Age dots: amber over 3 days, red over 7 days.</p>
    </div>
  );
}
