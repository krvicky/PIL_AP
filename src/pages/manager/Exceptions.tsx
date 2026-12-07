import { CheckCircle2, SearchX } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chip, DataTable, Dot, EmptyState, FilterBar, FilterSelect, FilterToggle, MoneyCell, PageHeader, StatStrip, SupplierCell } from '../../components/ui';
import { appNow } from '../../data/clock';
import { fmtDateTime, fmtMoney } from '../../format';
import { fmtDuration } from '../../store/selectors';
import { useStore } from '../../store/useStore';

export function Exceptions() {
  const { cases, invoices, suppliers } = useStore();
  const navigate = useNavigate();
  const [showDecided, setShowDecided] = useState(false);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  type Case = (typeof cases)[number];
  const invoiceOf = (c: Case) => invoices.find((i) => i.id === c.invoiceId);
  const supplierOf = (c: Case) => suppliers.find((s) => s.id === invoiceOf(c)?.supplierId)?.name ?? '';
  // A case is live while its invoice is escalated and undecided (the engine may have moved it since).
  const isLive = (c: Case) => !c.decision && invoiceOf(c)?.status === 'escalated';
  const heroOf = (c: Case) => invoiceOf(c)?.hero ?? 99;
  const visible = cases.filter((c) => showDecided || isLive(c));
  const needle = q.trim().toLowerCase();
  const rows = visible
    .filter((c) => !category || c.category === category)
    .filter((c) => !needle || [c.id, c.headline, c.category, supplierOf(c), invoiceOf(c)?.invoiceNo ?? ''].some((f) => f.toLowerCase().includes(needle)))
    .sort((a, b) => heroOf(a) - heroOf(b) || b.escalatedAt.localeCompare(a.escalatedAt));
  const live = cases.filter(isLive);
  const open = live.length;
  const categories = [...new Set(cases.map((c) => c.category))].sort();
  const liveValue = live.reduce((n, c) => n + (invoiceOf(c)?.amount ?? 0), 0);
  const high = live.filter((c) => c.priority === 'high').length;
  const now = new Date(appNow()).getTime();
  const avgAge = open ? live.reduce((n, c) => n + (now - new Date(c.escalatedAt).getTime()), 0) / open : 0;

  return (
    <div>
      <PageHeader title="Exceptions" subtitle={`${open} case${open === 1 ? '' : 's'} waiting for your decision.`} />
      <StatStrip stats={[
        { label: 'Open cases', value: open },
        { label: 'Value awaiting decision', value: fmtMoney(liveValue, 'USD') },
        { label: 'High priority', value: high, alert: high > 0 },
        { label: 'Average wait', value: open ? fmtDuration(avgAge) : '—', hint: 'since escalation' },
      ]} />
      <FilterBar search={q} onSearch={setQ} placeholder="Filter cases" count={`${rows.length} of ${visible.length} cases`}>
        <FilterSelect value={category} active={!!category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </FilterSelect>
        <FilterToggle checked={showDecided} onChange={setShowDecided}>Show decided</FilterToggle>
      </FilterBar>
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        onRowClick={(r) => navigate(`/manager/exceptions/${r.id}`)}
        empty={visible.length
          ? <EmptyState icon={SearchX} title="No cases match" hint="Try a different search or clear the filters." />
          : <EmptyState icon={CheckCircle2} title="No open cases" hint="Escalations from analysts and agents appear here." />}
        columns={[
          { key: 'id', header: 'Case', width: 'shrink', render: (r) => <span className="id-text">{r.id}</span> },
          { key: 'cat', header: 'Category', width: 'shrink', render: (r) => <Chip>{r.category}</Chip> },
          { key: 'head', header: 'Headline reason', className: 'min-w-[16rem]', render: (r) => {
            const note = [...r.thread].reverse().find((m) => m.role === 'analyst');
            return (
              <>
                {r.priority === 'high' && <span className="mr-1.5 inline-block align-middle"><Chip><Dot className="bg-ta-orange-deep" />High priority</Chip></span>}
                {r.headline}
                {note && <div className="mt-0.5 line-clamp-1 text-sm text-ta-grey-700" title={note.text}>{note.by}: “{note.text}”</div>}
              </>
            );
          } },
          { key: 'amt', header: 'Amount', align: 'right', width: 'shrink', render: (r) => { const i = invoiceOf(r); return i ? <MoneyCell amount={i.amount} currency={i.currency} /> : '—'; } },
          { key: 'sup', header: 'Supplier', render: (r) => <SupplierCell name={supplierOf(r)} sub={invoiceOf(r)?.invoiceNo} /> },
          { key: 'by', header: 'Escalated by', className: 'min-w-[9rem]', render: (r) => <>{r.escalatedBy}<div className="text-sm text-ta-grey-700">{fmtDateTime(r.escalatedAt)}</div></> },
          {
            key: 'st', header: 'Status', width: 'shrink', render: (r) => r.decision
              ? <Chip><Dot className="bg-ta-green" />Decided</Chip>
              : <Chip><Dot className="bg-ta-yellow" />Open</Chip>,
          },
        ]}
      />
    </div>
  );
}
