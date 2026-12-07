import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chip, DataTable, Dot, PageHeader } from '../../components/ui';
import { fmtDateTime, fmtMoney } from '../../format';
import { useStore } from '../../store/useStore';

export function Exceptions() {
  const { cases, invoices, suppliers } = useStore();
  const navigate = useNavigate();
  const [showDecided, setShowDecided] = useState(false);
  // A case is live while its invoice is escalated and undecided (the engine may have moved it since).
  const isLive = (c: (typeof cases)[number]) => !c.decision && invoices.find((i) => i.id === c.invoiceId)?.status === 'escalated';
  const heroOf = (c: (typeof cases)[number]) => invoices.find((i) => i.id === c.invoiceId)?.hero ?? 99;
  const rows = cases
    .filter((c) => showDecided || isLive(c))
    .sort((a, b) => heroOf(a) - heroOf(b) || b.escalatedAt.localeCompare(a.escalatedAt));
  const open = cases.filter(isLive).length;

  return (
    <div>
      <PageHeader
        title="Exceptions"
        subtitle={`${open} case${open === 1 ? '' : 's'} waiting for your decision.`}
        actions={
          <label className="flex items-center gap-2 text-base">
            <input type="checkbox" checked={showDecided} onChange={(e) => setShowDecided(e.target.checked)} className="accent-ta-orange" />
            Show decided
          </label>
        }
      />
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        onRowClick={(r) => navigate(`/manager/exceptions/${r.id}`)}
        empty="No open cases."
        columns={[
          { key: 'id', header: 'Case', render: (r) => <span className="id-text">{r.id}</span> },
          { key: 'cat', header: 'Category', render: (r) => <Chip>{r.category}</Chip> },
          { key: 'head', header: 'Headline reason', className: 'max-w-[420px]', render: (r) => {
            const note = [...r.thread].reverse().find((m) => m.role === 'analyst');
            return (
              <>
                {r.priority === 'high' && <span className="mr-1.5 inline-block align-middle"><Chip><Dot className="bg-ta-orange-deep" />High priority</Chip></span>}
                {r.headline}
                {note && <div className="mt-0.5 truncate text-caption text-ta-grey-700" title={note.text}>{note.by}: “{note.text}”</div>}
              </>
            );
          } },
          { key: 'amt', header: 'Amount', align: 'right', render: (r) => { const i = invoices.find((x) => x.id === r.invoiceId); return i ? fmtMoney(i.amount, i.currency, 2) : '—'; } },
          { key: 'sup', header: 'Supplier', render: (r) => { const i = invoices.find((x) => x.id === r.invoiceId); return suppliers.find((s) => s.id === i?.supplierId)?.name; } },
          { key: 'by', header: 'Escalated by', render: (r) => <>{r.escalatedBy}<div className="text-caption text-ta-grey-700">{fmtDateTime(r.escalatedAt)}</div></> },
          {
            key: 'st', header: 'Status', render: (r) => r.decision
              ? <Chip><Dot className="bg-ta-green" />Decided</Chip>
              : <Chip><Dot className="bg-ta-yellow" />Open</Chip>,
          },
        ]}
      />
    </div>
  );
}
