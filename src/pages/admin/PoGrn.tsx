import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { DataTable, EmptyState, FilterBar, MoneyCell, PageHeader, SupplierCell } from '../../components/ui';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { DocLink } from '../../components/documents/DocumentModal';
import { fmtDate, fmtNum, fmtQty } from '../../format';
import { useStore } from '../../store/useStore';

export function PoGrn() {
  const { purchaseOrders, goodsReceipts, suppliers } = useStore();
  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? '';
  const needle = q.trim().toLowerCase();
  const rows = purchaseOrders.filter((p) => !needle || [p.id, supplierName(p.supplierId), p.description].some((f) => f.toLowerCase().includes(needle)));

  return (
    <div>
      <PageHeader title="Purchase orders & receipts" subtitle="How much of each PO is used, and the receipts posted against it." />
      <FilterBar search={q} onSearch={setQ} placeholder="Search PO, supplier or description" count={`${rows.length} of ${purchaseOrders.length} POs`} />
      <DataTable
        rows={rows}
        empty={<EmptyState title="No purchase orders match" hint="Try a different search." />}
        rowKey={(r) => r.id}
        onRowClick={(r) => setOpenId(openId === r.id ? null : r.id)}
        expanded={(po) => {
          if (po.id !== openId) return null;
          const grns = goodsReceipts.filter((g) => g.poId === po.id);
          if (!grns.length) return <span className="text-ta-grey-700">No receipts posted yet.</span>;
          return (
            <table className="w-full text-sm">
              <thead className="label-caps text-left">
                <tr><th className="py-1">GRN / service confirmation</th><th>Type</th><th>Date</th><th>Lines</th><th>Vessel</th><th>Port</th><th></th></tr>
              </thead>
              <tbody>
                {grns.map((g) => (
                  <tr key={g.id} className="border-t border-ta-grey-200">
                    <td className="py-1"><span className="id-text">{g.id}</span></td><td>{g.docType}</td><td>{fmtDate(g.date)}</td><td>{g.lines.map((l) => `${l.description}: ${fmtQty(l.qty, l.unit)}`).join("; ")}</td>
                    <td>{g.vessel || "—"}</td><td>{g.port}</td><td className="text-right"><DocLink doc={{ kind: "grn", id: g.id }}>View</DocLink></td>
                  </tr>
                ))}
              </tbody>
            </table>
          );
        }}
        columns={[
          { key: 'x', header: '', width: 'shrink', render: (r) => (r.id === openId ? <ChevronDown size={16} className="text-ta-orange" /> : <ChevronRight size={16} className="text-ta-grey-400" />) },
          { key: 'id', header: 'PO', width: 'shrink', render: (r) => <><span className="id-text">{r.id}</span>{r.blanket && <div className="text-sm text-ta-grey-700">Blanket</div>}</> },
          { key: 'sup', header: 'Supplier', render: (r) => <SupplierCell name={supplierName(r.supplierId)} /> },
          { key: 'desc', header: 'Description', render: (r) => r.description },
          { key: 'val', header: 'Total value', align: 'right', width: 'shrink', render: (r) => <MoneyCell amount={r.value} currency={r.currency} digits={0} /> },
          { key: 'qty', header: 'Quantity', align: 'right', width: 'shrink', render: (r) => `${fmtNum(r.quantity)} ${r.unit}` },
          { key: 'cons', header: 'Consumed', align: 'right', width: 'shrink', render: (r) => <MoneyCell amount={r.consumedValue} currency={r.currency} digits={0} /> },
          { key: 'rem', header: 'Remaining', align: 'right', width: 'shrink', render: (r) => <MoneyCell amount={r.value - r.consumedValue} currency={r.currency} digits={0} /> },
          {
            key: 'bar', header: 'Used', className: 'w-[180px]', render: (r) => {
              const pct = (r.consumedValue / r.value) * 100;
              return (
                <div className="flex items-center gap-2">
                  <ProgressBar segments={[{ pct, className: pct > 90 ? 'bg-ta-orange-deep' : 'bg-ta-orange' }]} />
                  <span className="num w-10 text-right text-sm text-ta-grey-700">{Math.round(pct)}%</span>
                </div>
              );
            },
          },
        ]}
      />
    </div>
  );
}
