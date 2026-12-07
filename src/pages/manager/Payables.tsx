import { FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AgentChip } from '../../components/agent/Agent';
import { AuditTrail } from '../../components/audit/AuditTrail';
import { DocLink } from '../../components/documents/DocumentModal';
import { AgeCell } from '../../components/ui/AgeCell';
import { Button, DataTable, Modal, PageHeader, SourceBadge } from '../../components/ui';
import { useInvoiceViewer } from '../../store/useInvoiceViewer';
import { appNow, TODAY_ISO } from '../../data/clock';
import { agentVerdict } from '../../data/verdicts';
import { fmtDate, fmtDateTime, fmtMoney } from '../../format';
import { clearedByLabel, isOpenPayable } from '../../store/selectors';
import { useStore } from '../../store/useStore';

/** Read-only end of the flow: everything cleared and waiting for payment, with who or what cleared it. */
export function Payables() {
  const { invoices, suppliers } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const openFull = useInvoiceViewer((s) => s.open);
  const selected = invoices.find((i) => i.id === selectedId) ?? null;
  const rows = useMemo(
    () => invoices.filter(isOpenPayable).sort((a, b) => a.dueDate.localeCompare(b.dueDate) || (b.clearedAt ?? '').localeCompare(a.clearedAt ?? '')),
    [invoices],
  );
  const total = rows.reduce((a, i) => a + i.amount, 0);
  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name;

  return (
    <div>
      <PageHeader
        title="Payables queue"
        subtitle={`${rows.length} invoices worth ${fmtMoney(total, 'USD', 2)} cleared and waiting for payment. Read-only view.`}
      />
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        onRowClick={(r) => setSelectedId(r.id)}
        empty="Nothing waiting for payment."
        columns={[
          { key: 'no', header: 'Invoice no', render: (r) => <span className="id-text">{r.invoiceNo}</span> },
          { key: 'sup', header: 'Supplier', render: (r) => supplierName(r.supplierId) },
          { key: 'src', header: 'Source', render: (r) => <SourceBadge source={r.source} /> },
          { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoney(r.amount, r.currency, 2) },
          { key: 'inv', header: 'Invoice date', className: 'whitespace-nowrap', render: (r) => fmtDate(r.invoiceDate) },
          {
            key: 'due', header: 'Due', className: 'whitespace-nowrap', render: (r) => (
              <span className={r.dueDate < TODAY_ISO ? 'font-semibold text-ta-orange-deep' : ''}>
                {fmtDate(r.dueDate)}{r.dueDate < TODAY_ISO ? ' · overdue' : ''}
              </span>
            ),
          },
          {
            key: 'by', header: 'Cleared by', render: (r) => (r.clearedBy === 'agents'
              ? <AgentChip>Agents, no human touch</AgentChip>
              : <span className="text-sm">{clearedByLabel(r)}</span>),
          },
          { key: 'at', header: 'Cleared at', className: 'whitespace-nowrap', render: (r) => (r.clearedAt ? fmtDateTime(r.clearedAt) : '—') },
          { key: 'q', header: 'In this queue', className: 'whitespace-nowrap', render: (r) => <AgeCell ms={new Date(appNow()).getTime() - new Date(r.statusSince ?? r.receivedAt).getTime()} /> },
        ]}
      />

      <Modal open={!!selected} onClose={() => setSelectedId(null)} width={900}
        title={selected ? `Audit trail · ${selected.invoiceNo}` : ''}>
        {selected && (
          <div>
            <div className="mb-4 flex items-start justify-between gap-4 text-sm">
              <div>
                <div className="font-medium">{supplierName(selected.supplierId)} · {fmtMoney(selected.amount, selected.currency, 2)}</div>
                <div className="text-ta-grey-700">{agentVerdict(selected).short} · cleared by {clearedByLabel(selected)}</div>
              </div>
              <span className="flex shrink-0 items-center gap-3">
                <DocLink doc={{ kind: 'invoice', id: selected.id }}><FileText size={13} /> View invoice</DocLink>
                <Button size="sm" variant="secondary" onClick={() => { const id = selected.id; setSelectedId(null); openFull(id); }}>View full analysis</Button>
              </span>
            </div>
            <AuditTrail invoice={selected} />
          </div>
        )}
      </Modal>
    </div>
  );
}
