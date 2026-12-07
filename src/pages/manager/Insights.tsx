import { Sparkles } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, Chip, DataTable, Dot, HeaderBar, HighlightCard, KpiTile, PageHeader, ProgressBar } from '../../components/ui';
import { fmtDate, fmtMoney, fmtNum } from '../../format';
import { currentTier, daysUntil, DEMO_TODAY, isAllPass } from '../../store/selectors';
import { useStore } from '../../store/useStore';

const AXIS = { fontSize: 12, fill: '#595959', fontFamily: 'Calibri, Carlito, sans-serif' };
const k = (n: number) => `${Math.round(n / 1000)}k`;

function ChartCard({ title, data }: { title: string; data: { name: string; value: number }[] }) {
  return (
    <Card title={title}>
      <div className="h-[220px]">
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20 }}>
            <CartesianGrid horizontal={false} stroke="#EBEBEB" />
            <XAxis type="number" tick={AXIS} tickFormatter={k} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" tick={AXIS} width={150} axisLine={false} tickLine={false} />
            <Tooltip formatter={(v: number) => fmtMoney(v)} cursor={{ fill: '#FEF5EC' }} />
            <Bar dataKey="value" fill="#F7901D" barSize={14} radius={[0, 2, 2, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function Insights() {
  const { invoices, suppliers, contracts, purchaseOrders, cases } = useStore();

  const checked = invoices.filter((i) => i.status !== 'processing');
  const touchless = checked.filter(isAllPass).length;
  const atRisk = invoices.filter((i) => i.status === 'needs_action' || i.status === 'escalated').reduce((a, i) => a + i.amount, 0);
  const openCases = cases.filter((c) => !c.decision).length;
  const overbilling = invoices.reduce((a, i) => a + (i.overbilledAmount ?? 0), 0);
  const overbilledCount = invoices.filter((i) => i.overbilledAmount).length;

  const sum = (key: (i: (typeof invoices)[number]) => string) => {
    const m = new Map<string, number>();
    invoices.forEach((i) => m.set(key(i), (m.get(key(i)) ?? 0) + i.amount));
    return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  };
  const bySupplier = sum((i) => suppliers.find((s) => s.id === i.supplierId)?.name ?? i.supplierId);
  const byPort = sum((i) => i.port);

  const renewals = contracts
    .filter((c) => c.status !== 'draft' && daysUntil(c.validTo) <= 90 && daysUntil(c.validTo) >= -30)
    .sort((a, b) => a.validTo.localeCompare(b.validTo));

  const forecast = purchaseOrders.map((po) => {
    const months = Math.max(1, (DEMO_TODAY.getTime() - new Date(po.createdAt).getTime()) / (30 * 86_400_000));
    const burn = po.consumedValue / months;
    const remaining = po.value - po.consumedValue;
    const monthsLeft = burn > 0 ? remaining / burn : Infinity;
    const runOut = new Date(DEMO_TODAY.getTime() + monthsLeft * 30 * 86_400_000);
    const pending = invoices
      .filter((i) => i.poId === po.id && (i.status === 'needs_action' || i.status === 'escalated' || i.status === 'processing'))
      .reduce((a, i) => a + i.amount, 0);
    return { po, burn, remaining, monthsLeft, runOut, pending, exceeded: pending > remaining };
  }).sort((a, b) => a.monthsLeft - b.monthsLeft);
  const soon = forecast.filter((f) => f.monthsLeft < 1);
  const exceeded = forecast.filter((f) => f.exceeded);
  const supplierOf = (id: string) => suppliers.find((s) => s.id === id);

  const tiers = contracts
    .filter((c) => c.status !== 'draft' && c.status !== 'expired')
    .map((c) => ({ c, ...currentTier(c) }))
    .filter((t) => t.next || t.tier.discountPct > 0)
    .sort((a, b) => Number(!!a.next) - Number(!!b.next) || b.progressPct - a.progressPct);

  return (
    <div>
      <PageHeader title="Insights" subtitle="Spend, contract and PO health across all suppliers." />
      <div className="grid grid-cols-5 gap-4">
        <KpiTile value={`${checked.length ? Math.round((touchless / checked.length) * 100) : 0}%`} label="Touchless rate" sub={`${touchless} of ${checked.length} invoices passed all checks`} />
        <KpiTile value={fmtNum(invoices.length)} label="Invoices this period" />
        <KpiTile value={openCases} label="Open manager cases" />
        <KpiTile value={fmtMoney(atRisk)} label="Value awaiting a decision" />
        <KpiTile value={fmtMoney(overbilling, 'USD', 2)} label="Overbilling caught by agents" sub={`${overbilledCount} invoices with billed amounts above what is due`} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-5">
        <ChartCard title="Invoice value by supplier" data={bySupplier} />
        <ChartCard title="Invoice value by geography" data={byPort} />
      </div>

      <div className="mt-6 grid grid-cols-12 gap-5">
        <div className="col-span-8">
          <HeaderBar tier="secondary" className="mb-3">PO exhaustion forecast</HeaderBar>
          <DataTable rows={forecast.slice(0, 8)} rowKey={(f) => f.po.id} columns={[
            { key: 'po', header: 'PO', render: (f) => <b>{f.po.id}</b> },
            { key: 's', header: 'Supplier · port', render: (f) => <>{supplierOf(f.po.supplierId)?.name}<div className="text-[12px] text-ta-grey-700">{supplierOf(f.po.supplierId)?.port}{f.po.blanket ? ' · blanket PO' : ''}</div></> },
            { key: 'r', header: 'Remaining', align: 'right', render: (f) => fmtMoney(f.remaining) },
            { key: 'b', header: 'Monthly burn', align: 'right', render: (f) => fmtMoney(f.burn) },
            { key: 'p', header: 'Pending invoices', align: 'right', render: (f) => (f.pending ? <span className={f.exceeded ? 'font-bold text-ta-orange-deep' : ''}>{fmtMoney(f.pending, 'USD', 2)}</span> : '—') },
            {
              key: 'o', header: 'Runs out', render: (f) => f.exceeded ? <Chip><Dot className="bg-ta-orange-deep" />Exceeded now</Chip> : (
                <Chip><Dot className={f.monthsLeft < 1 ? 'bg-ta-orange-deep' : f.monthsLeft < 2 ? 'bg-ta-yellow' : 'bg-ta-green'} />{fmtDate(f.runOut.toISOString())}</Chip>
              ),
            },
          ]} />
        </div>
        <div className="col-span-4">
          <HighlightCard title={<span className="flex items-center gap-2"><Sparkles size={16} className="text-ta-orange" /> AI forecast summary</span>}>
            {exceeded.map((f) => (
              <p key={f.po.id} className="mb-2 text-[14px]">
                <b>PO {f.po.id}</b> ({supplierOf(f.po.supplierId)?.name}, {supplierOf(f.po.supplierId)?.port}) is already exceeded:
                pending invoices of {fmtMoney(f.pending, 'USD', 2)} against {fmtMoney(f.remaining, 'USD', 2)} remaining,
                {' '}{fmtMoney(f.pending - f.remaining, 'USD', 2)} over.
              </p>
            ))}
            <p className="text-[14px]">
              {soon.length} PO{soon.length === 1 ? '' : 's'} will run out within a month at the current burn rate
              {soon.length ? `: ${soon.map((f) => f.po.id).join(', ')}.` : '.'} Raise top-ups now to avoid invoices stopping at 3-way match.
            </p>
            <p className="mt-2 text-[12px] italic text-ta-grey-700">Templated narrative for the demo.</p>
          </HighlightCard>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-5">
        <div>
          <HeaderBar tier="tertiary" className="mb-3">Contracts due for renewal</HeaderBar>
          <DataTable rows={renewals} rowKey={(c) => c.id} empty="None in the next 90 days." columns={[
            { key: 'id', header: 'Contract', render: (c) => <b>{c.id}</b> },
            { key: 's', header: 'Supplier', render: (c) => suppliers.find((s) => s.id === c.supplierId)?.name },
            { key: 'to', header: 'Ends', render: (c) => fmtDate(c.validTo) },
            { key: 'd', header: 'Days left', align: 'right', render: (c) => daysUntil(c.validTo) },
          ]} />
        </div>
        <div>
          <HeaderBar tier="tertiary" className="mb-3">Volume-discount threshold tracker</HeaderBar>
          <Card>
            <ul className="space-y-3">
              {tiers.map(({ c, next, tier, progressPct }) => (
                <li key={c.id}>
                  <div className="flex justify-between text-[13px]">
                    <span><b>{suppliers.find((s) => s.id === c.supplierId)?.name}</b> · {c.serviceType}</span>
                    {next
                      ? <span className="text-ta-grey-700">{fmtNum(c.volumeYtd)} / {fmtNum(next.fromQty)} {c.volumeUnit ?? ''} → {next.discountPct}%</span>
                      : <Chip><Dot className="bg-ta-green" />Tier reached · {tier.discountPct}% · {fmtNum(c.volumeYtd)} {c.volumeUnit ?? ''}</Chip>}
                  </div>
                  <ProgressBar className="mt-1" segments={[{ pct: progressPct, className: 'bg-ta-orange' }]} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
