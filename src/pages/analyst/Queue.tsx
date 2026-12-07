import { MessageSquare, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AgentBanner, AgentGlyph } from '../../components/agent/Agent';
import type { Column } from '../../components/ui';
import { AgeCell, CheckStrip, Chip, DataTable, Dot, EmptyState, FilterBar, FilterSelect, MoneyCell, PageHeader, SourceBadge, StatStrip, SupplierCell } from '../../components/ui';
import { appNow, TODAY_ISO } from '../../data/clock';
import { CHECK_STAGES, stageOutcome } from '../../data/checks';
import { agentVerdict } from '../../data/verdicts';
import { fmtDate, fmtMoney } from '../../format';
import { ageDot, clearedByLabel, countByStatus, fmtDuration, heroFirst, isOpenPayable, type QueueTab } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { Invoice } from '../../types';

const msSince = (iso?: string) => Math.max(0, new Date(appNow()).getTime() - new Date(iso ?? appNow()).getTime());
type SortKey = 'default' | 'age' | 'amount' | 'received';
const SORTS: Record<SortKey, string> = { default: 'Sort: priority', age: 'Sort: oldest first', amount: 'Sort: largest amount', received: 'Sort: newest first' };
const followUpOverdue = (i: Invoice) => !!i.hold?.followUp && i.hold.followUp < TODAY_ISO;

/** One page per analyst queue (left-rail items). */
export const ANALYST_PAGES: Record<QueueTab, { path: string; title: string; subtitle: string }> = {
  needs_action: { path: '/analyst/queue', title: 'Invoice queue', subtitle: 'Invoices the agents stopped for your review, with their findings and drafts ready.' },
  on_hold: { path: '/analyst/on-hold', title: 'On hold', subtitle: 'Invoices waiting on a supplier, a colleague or a document. Release them when the answer arrives.' },
  payables_queue: { path: '/analyst/payables', title: 'Payables queue', subtitle: 'Cleared invoices waiting for the next payment run.' },
  escalated: { path: '/analyst/escalated', title: 'Escalated to manager', subtitle: 'Invoices with the manager, by you or by the agents.' },
};

export function Queue({ status = 'needs_action' }: { status?: QueueTab }) {
  const invoices = useStore((s) => s.invoices);
  const suppliers = useStore((s) => s.suppliers);
  const lastVisit = useStore((s) => s.analystLastVisit);
  const ageT = useStore((s) => s.engine.thresholds);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [source, setSource] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [sort, setSort] = useState<SortKey>('default');
  const tab = status;
  const page = ANALYST_PAGES[tab];
  // Old tab links (?tab=…) go to their own page now.
  const legacy = params.get('tab') as QueueTab | null;
  const inTab = invoices.filter((i) => (tab === 'payables_queue' ? isOpenPayable(i) : i.status === tab));
  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? '';
  const needle = q.trim().toLowerCase();
  const rows = inTab
    .filter((i) => !source || i.source === source)
    .filter((i) => !supplierId || i.supplierId === supplierId)
    .filter((i) => !needle || [i.invoiceNo, supplierName(i.supplierId), i.vessel, i.voyage, i.poId].some((f) => f.toLowerCase().includes(needle)))
    .sort((a, b) => {
      if (sort === 'age') return a.receivedAt.localeCompare(b.receivedAt);
      if (sort === 'amount') return b.amount - a.amount;
      if (sort === 'received') return b.receivedAt.localeCompare(a.receivedAt);
      return heroFirst(a, b);
    });
  const suppliersInTab = [...new Set(inTab.map((i) => i.supplierId))].map((id) => ({ id, name: supplierName(id) })).sort((a, b) => a.name.localeCompare(b.name));
  const processing = countByStatus(invoices, 'processing');
  const touchless = invoices.filter((i) => i.clearedBy === 'agents' && i.clearedAt && i.clearedAt > lastVisit).length;
  const needAction = countByStatus(invoices, 'needs_action');
  const currencies = [...new Set(inTab.map((i) => i.currency))];
  const total = inTab.reduce((n, i) => n + i.amount, 0);
  const oldestMs = Math.max(0, ...inTab.map((i) => msSince(i.receivedAt)));
  const overRed = inTab.filter((i) => ageDot(msSince(i.receivedAt), ageT.ageAmberDays, ageT.ageRedDays) === 'bg-ta-orange-deep').length;

  const invoiceCol: Column<Invoice> = { key: 'no', header: 'Invoice no', width: 'shrink', render: (r) => <><span className="id-text">{r.invoiceNo}</span><div className="mt-1"><SourceBadge source={r.source} /></div></> };
  const supplierCol: Column<Invoice> = {
    key: 'sup', header: 'Supplier · vessel / voyage', className: 'min-w-[16rem]', render: (r) => (
      <SupplierCell
        name={supplierName(r.supplierId)}
        sub={<>{r.vessel ? `${r.vessel} / ${r.voyage || 'voyage missing'}` : 'Depot service'} · {r.route ?? r.port}</>}
      />
    ),
  };
  const amountCol: Column<Invoice> = { key: 'amt', header: 'Amount', align: 'right', width: 'shrink', render: (r) => <MoneyCell amount={r.amount} currency={r.currency} /> };
  const ageCols: Column<Invoice>[] = [
    { key: 'age', header: 'Age', width: 'shrink', render: (r) => <AgeCell ms={msSince(r.receivedAt)} sub={fmtDate(r.receivedAt)} /> },
    { key: 'inq', header: 'In this queue', width: 'shrink', render: (r) => <AgeCell ms={msSince(r.statusSince ?? r.receivedAt)} /> },
    {
      key: 'com', header: <MessageSquare size={14} aria-label="Comments" />, align: 'center', width: 'shrink', render: (r) => (
        <span className={`inline-flex items-center gap-1 text-sm ${r.comments.length ? 'text-black' : 'text-ta-grey-500'}`} title={`${r.comments.length} comments`}>
          <MessageSquare size={13} /> {r.comments.length}
        </span>
      ),
    },
  ];

  const columns: Column<Invoice>[] = tab === 'on_hold'
    ? [
      { key: 'no', header: 'Invoice no', width: 'shrink', render: (r) => <span className="id-text">{r.invoiceNo}</span> },
      { key: 'sup', header: 'Supplier', render: (r) => <SupplierCell name={supplierName(r.supplierId)} /> },
      {
        key: 'reason', header: 'Reason', className: 'max-w-[13rem]', render: (r) => (
          <>
            <div className="font-medium">{r.hold?.reason}</div>
            <div className="truncate text-sm text-ta-grey-700" title={r.hold?.comment}>{r.hold?.comment}</div>
          </>
        ),
      },
      { key: 'since', header: 'Held since', width: 'shrink', render: (r) => (r.hold ? fmtDate(r.hold.since) : '—') },
      { key: 'days', header: 'Days on hold', align: 'right', width: 'shrink', render: (r) => (r.hold ? Math.floor(msSince(r.hold.since) / 86_400_000) : '—') },
      {
        key: 'fu', header: 'Follow-up', width: 'shrink', render: (r) => (!r.hold?.followUp ? '—' : followUpOverdue(r)
          ? <Chip><Dot className="bg-ta-orange-deep" />{fmtDate(r.hold.followUp)} · overdue</Chip>
          : fmtDate(r.hold.followUp)),
      },
      { key: 'age', header: 'Age', width: 'shrink', render: (r) => <AgeCell ms={msSince(r.receivedAt)} /> },
      ...ageCols.slice(1),
    ]
    : [
      invoiceCol,
      supplierCol,
      {
        key: 'checks', header: 'Checks', width: 'shrink', render: (r) => (
          <CheckStrip items={CHECK_STAGES.map((st) => ({ stage: st, outcome: stageOutcome(r.checks[st]) }))} />
        ),
      },
      {
        key: 'verdict', header: 'Agent verdict', className: 'min-w-[10rem] max-w-[15rem]', render: (r) => (
          <span className="flex items-start gap-1.5 text-sm text-ta-charcoal"><span className="mt-0.5"><AgentGlyph size={13} /></span>{agentVerdict(r).short}</span>
        ),
      },
      amountCol,
      ...(tab === 'payables_queue' ? [{ key: 'cleared', header: 'Cleared by', className: 'min-w-[8rem]', render: (r: Invoice) => <span className="text-sm">{clearedByLabel(r)}</span> }] : []),
      ...ageCols,
    ];

  if (legacy && legacy !== tab && ANALYST_PAGES[legacy]) return <Navigate to={ANALYST_PAGES[legacy].path} replace />;

  return (
    <div>
      <PageHeader
        title={page.title}
        subtitle={tab === 'needs_action' && processing ? `${page.subtitle} ${processing} more invoice${processing > 1 ? 's are' : ' is'} still with the agents.` : page.subtitle}
      />
      {tab === 'needs_action' && (
        <AgentBanner slim className="mb-4"
          headline={`${touchless} invoice${touchless === 1 ? '' : 's'} cleared without human touch since your last visit, ${needAction} need${needAction === 1 ? 's' : ''} your action`} />
      )}
      <StatStrip stats={[
        { label: 'In this queue', value: inTab.length, hint: tab === 'needs_action' && processing ? `${processing} more with the agents` : undefined },
        { label: 'Total value', value: currencies.length > 1 ? `${fmtMoney(total, 'USD')}*` : fmtMoney(total, currencies[0] ?? 'USD'), hint: currencies.length > 1 ? `*Mixed currencies: ${currencies.join(', ')}` : undefined },
        { label: 'Oldest invoice', value: inTab.length ? fmtDuration(oldestMs) : '—', hint: 'since received' },
        { label: `Older than ${ageT.ageRedDays} days`, value: overRed, alert: overRed > 0, hint: 'red age dot' },
      ]} />
      <FilterBar search={q} onSearch={setQ} placeholder="Filter this queue" count={`${rows.length} of ${inTab.length} invoices`}>
        <FilterSelect value={source} active={!!source} onChange={(e) => setSource(e.target.value)} aria-label="Filter by source">
          <option value="">All sources</option>
          {['EDI', 'Email', 'SharePoint', 'Manual'].map((x) => <option key={x}>{x}</option>)}
        </FilterSelect>
        <FilterSelect value={supplierId} active={!!supplierId} onChange={(e) => setSupplierId(e.target.value)} aria-label="Filter by supplier">
          <option value="">All suppliers</option>
          {suppliersInTab.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </FilterSelect>
        <FilterSelect value={sort} active={sort !== 'default'} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort">
          {(Object.keys(SORTS) as SortKey[]).map((k) => <option key={k} value={k}>{SORTS[k]}</option>)}
        </FilterSelect>
      </FilterBar>
      <div>
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/analyst/invoice/${r.id}`, { state: { from: pathname, label: page.title } })}
          // Past follow-up date: a left border marker instead of full-row colouring.
          rowClassName={(r) => (tab === 'on_hold' && followUpOverdue(r) ? 'shadow-[inset_3px_0_0_#FE5304]' : undefined)}
          empty={inTab.length
            ? <EmptyState icon={SearchX} title="No invoices match" hint="Try a different search or clear the filters." />
            : <EmptyState title="Nothing here right now" hint="New invoices appear here as the agents finish their checks." />}
          columns={columns}
        />
      </div>
      <p className="mt-2 text-caption text-ta-grey-600">Age dots: amber after {ageT.ageAmberDays} days, red after {ageT.ageRedDays} days (set in the Validation engine).</p>
    </div>
  );
}
