import { ArrowLeft, FileText, Mail } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { DocLink } from '../../components/documents/DocumentModal';
import { Card, Chip, DataTable, HeaderBar, PageHeader } from '../../components/ui';
import { fmtDate, fmtMoney, fmtNum } from '../../format';
import { currentTier } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import type { DocRef } from '../../types';
import { ContractStatusChip } from './contractUi';

interface TimelineEntry {
  id: string;
  date: string;
  kind: 'Amendment' | 'Time-bound rate approval';
  title: string;
  detail?: string;
  doc: DocRef;
  docLabel: string;
  isEmail: boolean;
}

export function ContractDetail() {
  const { id } = useParams();
  const { contracts, suppliers } = useStore();
  const c = contracts.find((x) => x.id === id);
  if (!c) return <PageHeader title="Contract not found" back={<BackLink />} />;
  const supplier = suppliers.find((s) => s.id === c.supplierId);
  const { tier } = currentTier(c);

  const timeline: TimelineEntry[] = [
    ...c.amendments.map((a) => ({
      id: a.id, date: a.date, kind: 'Amendment' as const, title: a.summary,
      doc: { kind: a.docType === 'email' ? 'approval_email' : 'addendum', id: a.id } as DocRef,
      docLabel: a.docRef, isEmail: a.docType === 'email',
    })),
    ...c.tempRateApprovals.map((t) => ({
      id: t.id, date: t.validFrom, kind: 'Time-bound rate approval' as const,
      title: `${t.item} at ${fmtMoney(t.rate, c.currency, 2)}${t.reason ? ` (${t.reason.toLowerCase()})` : ''}`,
      detail: `Valid ${fmtDate(t.validFrom)} – ${fmtDate(t.validTo)} · approved by ${t.approvedBy}`,
      doc: { kind: 'approval_email', id: t.id } as DocRef, docLabel: t.docRef, isEmail: t.docType === 'email',
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <PageHeader
        back={<BackLink />}
        title={`${c.id} · ${supplier?.name}`}
        subtitle={`${c.serviceType} · ${fmtDate(c.validFrom)} – ${fmtDate(c.validTo)} · source: ${c.source}`}
        actions={<>
          <DocLink doc={{ kind: 'contract', id: c.id }}><FileText size={14} /> View contract</DocLink>
          <ContractStatusChip status={c.status} />
        </>}
      />
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-7 space-y-6">
          <section>
            <HeaderBar tier="secondary" className="mb-3">Rate card</HeaderBar>
            <DataTable rows={c.rateCard} rowKey={(r) => r.item} columns={[
              { key: 'item', header: 'Item', render: (r) => r.item },
              { key: 'unit', header: 'Unit', render: (r) => r.unit },
              { key: 'rate', header: 'Contract rate', align: 'right', render: (r) => fmtMoney(r.rate, r.currency, 2) },
            ]} />
            {timeline.length > 0 && <p className="mt-2 text-[13px] text-ta-grey-700">Rates as signed. Changes since then are in the timeline.</p>}
          </section>
          <section>
            <HeaderBar tier="tertiary" className="mb-3">Volume-discount tiers</HeaderBar>
            <DataTable rows={c.discountTiers} rowKey={(r) => String(r.fromQty)} columns={[
              { key: 'range', header: 'Annual volume', render: (r) => `${fmtNum(r.fromQty)} – ${r.toQty === null ? 'and above' : fmtNum(r.toQty)} ${c.volumeUnit ?? ''}` },
              { key: 'pct', header: 'Discount', align: 'right', render: (r) => `${r.discountPct}%` },
              { key: 'cur', header: '', align: 'right', render: (r) => (r === tier ? <Chip>Current · {fmtNum(c.volumeYtd)} {c.volumeUnit ?? ''} YTD</Chip> : null) },
            ]} />
          </section>
        </div>
        <div className="col-span-5">
          <HeaderBar tier="secondary" className="mb-3">Amendments & approvals</HeaderBar>
          <Card>
            {timeline.length === 0 && <p className="text-ta-grey-700">No amendments or time-bound approvals.</p>}
            <ol className="relative ml-2 border-l-2 border-ta-grey-200">
              {timeline.map((t) => (
                <li key={t.id} className="mb-5 ml-5 last:mb-0">
                  <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-ta-peach" />
                  <div className="text-[12px] text-ta-grey-700">{fmtDate(t.date)} · {t.kind}</div>
                  <div className="font-bold">{t.title}</div>
                  {t.detail && <div className="text-[13px] text-ta-grey-700">{t.detail}</div>}
                  <div className="mt-1">
                    <DocLink doc={t.doc}>{t.isEmail ? <Mail size={13} /> : <FileText size={13} />} {t.docLabel}</DocLink>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/admin/contracts" className="mb-2 inline-flex items-center gap-1 text-[13px] text-ta-charcoal hover:text-ta-orange">
      <ArrowLeft size={14} /> Contracts
    </Link>
  );
}
