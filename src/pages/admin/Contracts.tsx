import { Building2, Cloud, Database, FileSignature, Mail, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Chip, ConnectorTile, DataTable, HeaderBar, PageHeader } from '../../components/ui';
import { fmtDate } from '../../format';
import { useStore } from '../../store/useStore';
import { ContractStatusChip } from './contractUi';

const ICON: Record<string, LucideIcon> = { 'c-email': Mail, 'c-sharepoint': Cloud, 'c-ariba': Building2, 'c-oracle': Database, 'c-icertis': FileSignature };

export function Contracts() {
  const { contractConnectors, contracts, suppliers } = useStore();
  const navigate = useNavigate();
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
        <DataTable
          rows={contracts}
          rowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/admin/contracts/${r.id}`)}
          columns={[
            { key: 'id', header: 'Contract', render: (r) => <span className="id-text">{r.id}</span> },
            { key: 'sup', header: 'Supplier', render: (r) => suppliers.find((s) => s.id === r.supplierId)?.name },
            { key: 'svc', header: 'Service type', render: (r) => r.serviceType },
            { key: 'valid', header: 'Validity', render: (r) => `${fmtDate(r.validFrom)} – ${fmtDate(r.validTo)}` },
            { key: 'src', header: 'Source', render: (r) => <Chip>{r.source}</Chip> },
            { key: 'status', header: 'Status', render: (r) => <ContractStatusChip status={r.status} /> },
          ]}
        />
      </div>
    </div>
  );
}
