import { FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AgentChip } from '../../components/agent/Agent';
import { DocLink } from '../../components/documents/DocumentModal';
import { DataTable, Modal, PageHeader, SourceBadge } from '../../components/ui';
import { DEMO_TODAY_ISO } from '../../data/demoClock';
import { agentVerdict } from '../../data/verdicts';
import { fmtDate, fmtDateTime, fmtMoney } from '../../format';
import { clearedByLabel, isOpenPayable } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { Invoice } from '../../types';

/** Read-only end of the flow: everything cleared and waiting for payment, with who or what cleared it. */
export function Payables() {
  const { invoices, suppliers, auditEvents } = useStore();
  const [selected, setSelected] = useState<Invoice | null>(null);
  const rows = useMemo(
    () => invoices.filter(isOpenPayable).sort((a, b) => a.dueDate.localeCompare(b.dueDate) || (b.clearedAt ?? '').localeCompare(a.clearedAt ?? '')),
    [invoices],
  );
  const total = rows.reduce((a, i) => a + i.amount, 0);
  const trail = selected
    ? auditEvents.filter((e) => e.invoiceId === selected.id).sort((a, b) => a.at.localeCompare(b.at))
    : [];
  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name;

  return (
    <div>
      <PageHeader
        title="Payables queue"
        subtitle={`${rows.length} invoices worth ${fmtMoney(total, 'USD', 2)} cleared and waiting for payment. Read-only: the demo ends here, before ERP posting.`}
      />
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        onRowClick={setSelected}
        empty="Nothing waiting for payment."
        columns={[
          { key: 'no', header: 'Invoice no', render: (r) => <span className="id-text">{r.invoiceNo}</span> },
          { key: 'sup', header: 'Supplier', render: (r) => supplierName(r.supplierId) },
          { key: 'src', header: 'Source', render: (r) => <SourceBadge source={r.source} /> },
          { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoney(r.amount, r.currency, 2) },
          { key: 'inv', header: 'Invoice date', className: 'whitespace-nowrap', render: (r) => fmtDate(r.invoiceDate) },
          {
            key: 'due', header: 'Due', className: 'whitespace-nowrap', render: (r) => (
              <span className={r.dueDate < DEMO_TODAY_ISO ? 'font-semibold text-ta-orange-deep' : ''}>
                {fmtDate(r.dueDate)}{r.dueDate < DEMO_TODAY_ISO ? ' · overdue' : ''}
              </span>
            ),
          },
          {
            key: 'by', header: 'Cleared by', render: (r) => (r.clearedBy === 'agents'
              ? <AgentChip>Agents, no human touch</AgentChip>
              : <span className="text-sm">{clearedByLabel(r)}</span>),
          },
          { key: 'at', header: 'Cleared at', className: 'whitespace-nowrap', render: (r) => (r.clearedAt ? fmtDateTime(r.clearedAt) : '—') },
        ]}
      />

      <Modal open={!!selected} onClose={() => setSelected(null)} width={680}
        title={selected ? `Audit trail · ${selected.invoiceNo}` : ''}>
        {selected && (
          <div>
            <div className="mb-4 flex items-start justify-between gap-4 text-sm">
              <div>
                <div className="font-medium">{supplierName(selected.supplierId)} · {fmtMoney(selected.amount, selected.currency, 2)}</div>
                <div className="text-ta-grey-700">{agentVerdict(selected).short} · cleared by {clearedByLabel(selected)}</div>
              </div>
              <DocLink doc={{ kind: 'invoice', id: selected.id }}><FileText size={13} /> View invoice</DocLink>
            </div>
            <ol className="relative ml-2 border-l-2 border-ta-grey-150">
              {trail.map((e) => (
                <li key={e.id} className="mb-3 ml-5 last:mb-0">
                  <span className={`absolute -left-[6px] mt-1.5 h-2.5 w-2.5 rounded-full ${e.kind === 'agent' ? 'bg-ta-orange' : 'bg-ta-charcoal'}`} />
                  <div className="flex items-center gap-2 text-caption text-ta-grey-700">
                    {fmtDateTime(e.at)}
                    {e.kind === 'agent' ? <AgentChip>{e.actor.replace('Agent: ', '')}</AgentChip> : <span className="font-medium text-black">{e.actor}</span>}
                  </div>
                  <div className="text-sm">{e.message}</div>
                </li>
              ))}
              {trail.length === 0 && <li className="ml-5 text-sm text-ta-grey-700">No events recorded.</li>}
            </ol>
          </div>
        )}
      </Modal>
    </div>
  );
}
