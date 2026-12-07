import { Building2, Cloud, Database, FileSignature, Mail, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chip, ConnectorTile, DataTable, EmptyState, FilterBar, HeaderBar, PageHeader, SupplierCell } from '../../components/ui';
import { fmtDate } from '../../format';
import { useStore } from '../../store/useStore';
import { ContractStatusChip } from './contractUi';

const ICON: Record<string, LucideIcon> = { 'c-email': Mail, 'c-sharepoint': Cloud, 'c-ariba': Building2, 'c-oracle': Database, 'c-icertis': FileSignature };

export function Contracts() {
  const { contractConnectors, contracts, suppliers } = useStore();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? '';
  const needle = q.trim().toLowerCase();
  const rows = contracts.filter((c) => !needle || [c.id, supplierName(c.supplierId), c.serviceType, c.source].some((f) => f.toLowerCase().includes(needle)));
  return (
    <div>
      <PageHeader title="Contracts" subtitle="Rate cards, discounts and approvals the contract agent checks against." />
      <div className="grid grid-cols-5 gap-4">
        {contractConnectors.map((c) => (
          <ConnectorTile key={c.id} connector={c} icon={ICON[c.id]} receivedLabel="contracts synced" />
        ))}
      </div>
      <div className="mt-8">
        <HeaderBar tier="secondary" className="mb-3">Contract list</HeaderBar>
        <FilterBar search={q} onSearch={setQ} placeholder="Search contract, supplier or service" count={`${rows.length} of ${contracts.length} contracts`} />
        <DataTable
          rows={rows}
          empty={<EmptyState title="No contracts match" hint="Try a different search." />}
          rowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/admin/contracts/${r.id}`)}
          columns={[
            { key: 'id', header: 'Contract', width: 'shrink', render: (r) => <span className="id-text">{r.id}</span> },
            { key: 'sup', header: 'Supplier', render: (r) => <SupplierCell name={supplierName(r.supplierId)} /> },
            { key: 'svc', header: 'Service type', render: (r) => r.serviceType },
            { key: 'valid', header: 'Validity', width: 'shrink', render: (r) => `${fmtDate(r.validFrom)} – ${fmtDate(r.validTo)}` },
            { key: 'src', header: 'Source', width: 'shrink', render: (r) => <Chip>{r.source}</Chip> },
            { key: 'status', header: 'Status', width: 'shrink', render: (r) => <ContractStatusChip status={r.status} /> },
          ]}
        />
      </div>
    </div>
  );
}
