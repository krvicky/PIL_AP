import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AgentBanner, AgentCard } from '../../components/agent/Agent';
import { Card, Chip, DataTable, Dot, KpiTile, PageHeader, ProgressBar, Select } from '../../components/ui';
import { EXCEPTION_CATEGORIES } from '../../data/checks';
import { TODAY_ISO } from '../../data/clock';
import { fmtDate, fmtMoney, fmtNum } from '../../format';
import {
  cashView, DEFAULT_MONTH, discountWatch, exceptionAgeing, expiringContracts, MONTHS, monthStats, pctChange, poForecast,
  prevMonth, splitRows, type MonthKey,
} from '../../store/insights';
import { useDocViewer } from '../../store/useDocViewer';
import { useStore } from '../../store/useStore';

// Guide §7: single series orange, previous period muted grey, #EBEBEB gridlines, 12px #595959 axis labels.
const ORANGE = '#F7901D';
const MUTED = '#D3D3D3';
const GRID = '#EBEBEB';
const AXIS = { fontSize: 13, fill: '#595959', fontFamily: '"IBM Plex Sans", Arial, sans-serif' };
const k = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : `${Math.round(n / 1000)}k`);
const pct = (n: number) => `${Math.round(n * 100)}%`;
const usd = (n: number) => fmtMoney(n, 'USD', 0);

/** Value change against last month. `good` says which direction is an improvement. */
function Delta({ cur, prev, good = 'up', unit }: { cur: number; prev?: number; good?: 'up' | 'down' | 'neutral'; unit?: 'pts' }) {
  if (prev === undefined) return <span className="text-caption text-ta-grey-600">No previous month</span>;
  const change = unit === 'pts' ? (cur - prev) * 100 : pctChange(cur, prev);
  if (change === null) return <span className="text-caption text-ta-grey-600">{cur ? 'New this month' : 'No change'}</span>;
  const flat = Math.abs(change) < (unit === 'pts' ? 0.5 : 0.005);
  const up = change > 0;
  const better = good === 'neutral' || flat ? null : (good === 'up') === up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const color = better === null ? 'text-ta-grey-700' : better ? 'text-ta-green' : 'text-ta-orange-deep';
  const label = unit === 'pts' ? `${up ? '+' : ''}${change.toFixed(1)} pts` : `${up ? '+' : ''}${(change * 100).toFixed(1)}%`;
  return (
    <span className={`inline-flex items-center gap-0.5 whitespace-nowrap text-caption font-medium ${color}`}>
      <Icon size={13} /> {label}
    </span>
  );
}

function SplitChart({ title, rows, prevLabel, curLabel, height = 200, money = true }: {
  title: string; rows: { name: string; current: number; previous: number }[]; prevLabel?: string; curLabel: string; height?: number; money?: boolean;
}) {
  return (
    <Card title={title}>
      <div style={{ height }}>
        <ResponsiveContainer>
          <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 16 }} barGap={2}>
            <CartesianGrid horizontal={false} stroke={GRID} />
            <XAxis type="number" tick={AXIS} tickFormatter={money ? k : undefined} axisLine={false} tickLine={false} allowDecimals={false} />
            <YAxis type="category" dataKey="name" tick={AXIS} width={128} axisLine={false} tickLine={false} interval={0} />
            <Tooltip formatter={(v: number) => (money ? usd(v) : v)} cursor={{ fill: '#FEF5EC' }} />
            <Legend iconSize={10} wrapperStyle={AXIS} />
            {prevLabel && <Bar name={prevLabel} dataKey="previous" fill={MUTED} barSize={8} isAnimationActive={false} />}
            <Bar name={curLabel} dataKey="current" fill={ORANGE} barSize={8} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

const Section = ({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) => (
  <section className="mt-8">
    <h2 className="font-display text-lg font-medium">{title}</h2>
    {sub && <p className="text-sm text-ta-grey-700">{sub}</p>}
    <div className="mt-3">{children}</div>
  </section>
);

export function Insights() {
  const { invoices, suppliers, contracts, purchaseOrders } = useStore();
  const openDoc = useDocViewer((s) => s.open);
  const [month, setMonth] = useState<MonthKey>(DEFAULT_MONTH);
  const input = useMemo(() => ({ invoices, suppliers, contracts, purchaseOrders }), [invoices, suppliers, contracts, purchaseOrders]);
  const prevKey = prevMonth(month);
  const cur = useMemo(() => monthStats(input, month), [input, month]);
  const prev = useMemo(() => (prevKey ? monthStats(input, prevKey) : undefined), [input, prevKey]);
  const m = MONTHS.find((x) => x.key === month)!;
  const pm = MONTHS.find((x) => x.key === prevKey);
  const supplier = (id: string) => suppliers.find((s) => s.id === id);

  const topSuppliers = [...cur.bySupplier.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, spend]) => ({
    id, spend, share: cur.value ? spend / cur.value : 0, prev: prev ? prev.bySupplier.get(id) ?? 0 : undefined,
  }));
  const categoryRows = EXCEPTION_CATEGORIES.map((c) => ({ name: c, current: cur.byCategory[c], previous: prev?.byCategory[c] ?? 0 }));
  const ageing = exceptionAgeing(input);
  const cash = cashView(input);
  const expiring = expiringContracts(input);
  const forecast = poForecast(input);
  const exceeded = forecast.filter((f) => f.exceeded);
  const soon = forecast.filter((f) => !f.exceeded && f.monthsLeft < 1);
  const tiers = discountWatch(input);
  const expiring60 = expiring[0].list.length + expiring[1].list.length;
  const valueChange = pctChange(cur.value, prev?.value);

  const narrative = [
    `${fmtNum(cur.processed)} invoices worth ${usd(cur.value)}${valueChange !== null && pm ? ` (${valueChange >= 0 ? '+' : ''}${(valueChange * 100).toFixed(1)}% on ${pm.short})` : ''}. `
      + `${pct(cur.touchlessRate)} cleared with no human touch; average time to the Payables queue ${cur.cycleDays.toFixed(1)} days.`,
    `Agents caught ${fmtMoney(cur.overbilling, 'USD', 2)} of overbilling on ${cur.overbilledInvoices} invoice${cur.overbilledInvoices === 1 ? '' : 's'} `
      + `and blocked ${cur.duplicates} duplicate${cur.duplicates === 1 ? '' : 's'} (${usd(cur.duplicateValue)}).`
      + (exceeded.length ? ` PO ${exceeded.map((f) => f.po.id).join(' and ')} ${exceeded.length === 1 ? 'is' : 'are'} already exceeded by pending invoices.` : '')
      + (expiring60 ? ` ${expiring60} contract${expiring60 === 1 ? '' : 's'} expire within 60 days.` : ''),
  ];

  return (
    <div>
      <PageHeader
        title="Insights"
        subtitle={`Accounts payable by invoice month${pm ? `, compared with ${pm.label.replace(' (month to date)', '')}` : ''}.`}
        actions={
          <Select value={month} onChange={(e) => setMonth(e.target.value as MonthKey)} className="w-72" aria-label="Month">
            {MONTHS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
          </Select>
        }
      />
      <AgentBanner headline={`${m.label}: agent summary`} narration={narrative} />

      {/* KPI row */}
      <div className="mt-5 grid grid-cols-6 gap-3">
        <KpiTile compact label="Invoices processed" value={fmtNum(cur.processed)} sub={<Delta cur={cur.processed} prev={prev?.processed} good="neutral" />} />
        <KpiTile compact label="Total invoice value" value={`$${k(cur.value)}`} sub={<Delta cur={cur.value} prev={prev?.value} good="neutral" />} />
        <KpiTile compact label="Touchless rate" value={pct(cur.touchlessRate)} sub={<Delta cur={cur.touchlessRate} prev={prev?.touchlessRate} unit="pts" />} />
        <KpiTile compact label="First-pass match" value={pct(cur.firstPassRate)} sub={<Delta cur={cur.firstPassRate} prev={prev?.firstPassRate} unit="pts" />} />
        <KpiTile compact label="Avg cycle time" value={`${cur.cycleDays.toFixed(1)} days`} sub={<Delta cur={cur.cycleDays} prev={prev?.cycleDays} good="down" />} />
        <KpiTile compact label="Open exceptions" value={fmtNum(cur.openExceptions)} sub={<Delta cur={cur.openExceptions} prev={prev?.openExceptions} good="down" />} />
      </div>
      <p className="mt-1.5 text-caption text-ta-grey-600">
        Arrows compare with {pm ? pm.label.replace(' (month to date)', '') : 'the previous month'}. Green is better, orange is worse. Cycle time is receipt to Payables queue; open exceptions are counted at month end.
      </p>

      {/* Spend, savings, cash */}
      <div className="mt-5 grid grid-cols-12 gap-5">
        <div className="col-span-7">
          <Card title="Top suppliers by spend">
            <DataTable rows={topSuppliers} rowKey={(r) => r.id} columns={[
              { key: 's', header: 'Supplier', render: (r) => supplier(r.id)?.name },
              { key: 'v', header: 'Spend', align: 'right', render: (r) => usd(r.spend) },
              { key: 'sh', header: 'Share', align: 'right', render: (r) => pct(r.share) },
              { key: 'd', header: `vs ${pm?.short ?? 'prev'}`, align: 'right', render: (r) => <Delta cur={r.spend} prev={r.prev} good="neutral" /> },
            ]} />
          </Card>
        </div>
        <div className="col-span-5 space-y-5">
          <Card title="Overbilling caught and duplicates blocked">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="label-caps">Overbilling caught</div>
                <div className="num font-display text-xl font-medium text-ta-orange">{fmtMoney(cur.overbilling, 'USD', 2)}</div>
                <div className="text-caption text-ta-grey-700">{cur.overbilledInvoices} invoice{cur.overbilledInvoices === 1 ? '' : 's'}</div>
                <Delta cur={cur.overbilling} prev={prev?.overbilling} good="neutral" />
              </div>
              <div>
                <div className="label-caps">Duplicates blocked</div>
                <div className="num font-display text-xl font-medium text-ta-orange">{cur.duplicates}</div>
                <div className="text-caption text-ta-grey-700">{usd(cur.duplicateValue)} not paid twice</div>
                <Delta cur={cur.duplicates} prev={prev?.duplicates} good="neutral" />
              </div>
            </div>
          </Card>
          <Card title="Cash view" actions={<span className="text-caption text-ta-grey-700">Unpaid, as of {fmtDate(TODAY_ISO)}</span>}>
            <div className="grid grid-cols-4 gap-3">
              {cash.map((c) => (
                <div key={c.label}>
                  <div className="label-caps">{c.label}</div>
                  <div className={`num font-display text-md font-medium ${c.label === 'Overdue' && c.count ? 'text-ta-orange-deep' : 'text-black'}`}>${k(c.value)}</div>
                  <div className="text-caption text-ta-grey-700">{c.count} invoice{c.count === 1 ? '' : 's'}</div>
                </div>
              ))}
            </div>
            <Link to="/manager/payables" className="mt-3 inline-block text-sm font-medium text-ta-orange hover:underline">Open Payables queue</Link>
          </Card>
        </div>
      </div>

      {/* Exceptions */}
      <div className="mt-5 grid grid-cols-12 gap-5">
        <div className="col-span-7">
          <SplitChart title="Exceptions by category (invoices)" rows={categoryRows} curLabel={m.short} prevLabel={pm?.short} height={230} money={false} />
        </div>
        <div className="col-span-5">
          <Card title="Exception ageing" actions={<span className="text-caption text-ta-grey-700">Open now</span>}>
            <div className="space-y-3">
              {ageing.map((a) => {
                const max = Math.max(1, ...ageing.map((x) => x.count));
                return (
                  <div key={a.name}>
                    <div className="flex justify-between text-sm"><span>{a.name}</span><span className="num">{a.count} · {usd(a.value)}</span></div>
                    <ProgressBar className="mt-1" segments={[{ pct: (a.count / max) * 100, className: 'bg-ta-orange' }]} />
                  </div>
                );
              })}
            </div>
            <Link to="/manager/exceptions" className="mt-3 inline-block text-sm font-medium text-ta-orange hover:underline">Open exceptions</Link>
          </Card>
        </div>
      </div>

      {/* Splits */}
      <Section title="Where the spend goes">
        <div className="grid grid-cols-3 gap-5">
          <SplitChart title="By port" rows={splitRows(cur.byPort, prev?.byPort)} curLabel={m.short} prevLabel={pm?.short} />
          <SplitChart title="By supplier category" rows={splitRows(cur.byType, prev?.byType)} curLabel={m.short} prevLabel={pm?.short} />
          <SplitChart title="By intake channel" rows={splitRows(cur.byChannel, prev?.byChannel, ['EDI', 'Email', 'SharePoint', 'Manual'])} curLabel={m.short} prevLabel={pm?.short} />
        </div>
      </Section>

      {/* Commercial watchlist (as of today) */}
      <Section title="Commercial watchlist" sub={`As of ${fmtDate(TODAY_ISO)}.`}>
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-8">
            <Card title="POs forecast to run out">
              <DataTable rows={forecast.slice(0, 6)} rowKey={(f) => f.po.id} columns={[
                { key: 'po', header: 'PO', render: (f) => <span className="id-text">{f.po.id}</span> },
                { key: 's', header: 'Supplier · port', render: (f) => <>{supplier(f.po.supplierId)?.name}<div className="text-caption text-ta-grey-700">{supplier(f.po.supplierId)?.port}{f.po.blanket ? ' · blanket PO' : ''}</div></> },
                { key: 'r', header: 'Remaining', align: 'right', render: (f) => usd(f.remaining) },
                { key: 'p', header: 'Pending', align: 'right', render: (f) => (f.pending ? <span className={f.exceeded ? 'font-semibold text-ta-orange-deep' : ''}>{usd(f.pending)}</span> : '—') },
                {
                  key: 'o', header: 'Projected run-out', render: (f) => (
                    <>
                      {f.exceeded
                        ? <Chip><Dot className="bg-ta-orange-deep" />Exceeded now</Chip>
                        : <Chip><Dot className={f.monthsLeft < 1 ? 'bg-ta-orange-deep' : f.monthsLeft < 2 ? 'bg-ta-yellow' : 'bg-ta-green'} />{fmtDate(f.runOut.toISOString())}</Chip>}
                      <div className="mt-0.5 whitespace-nowrap text-caption text-ta-grey-700">Run rate {usd(f.burn)}/mo</div>
                    </>
                  ),
                },
              ]} />
            </Card>
          </div>
          <div className="col-span-4">
            <AgentCard title="Agent note · PO run-out">
              {exceeded.map((f) => (
                <p key={f.po.id} className="mb-2">
                  <span className="id-text">PO {f.po.id}</span> ({supplier(f.po.supplierId)?.name}, {supplier(f.po.supplierId)?.port}) is already exceeded:
                  {' '}{fmtMoney(f.pending, 'USD', 2)} pending against {fmtMoney(f.remaining, 'USD', 2)} left, {fmtMoney(f.pending - f.remaining, 'USD', 2)} over.
                </p>
              ))}
              <p>{soon.length} more PO{soon.length === 1 ? '' : 's'} will run out within a month at the current run rate{soon.length ? ` (${soon.map((f) => f.po.id).join(', ')})` : ''}. Raise top-ups now so invoices don’t stop at the 3-way match.</p>
            </AgentCard>
          </div>

          <div className="col-span-8">
            <Card title="Contracts expiring">
              <div className="grid grid-cols-3 gap-4">
                {expiring.map((b) => (
                  <div key={b.label}>
                    <div className="label-caps mb-1">{b.label} · {b.list.length}</div>
                    {b.list.length === 0 && <div className="text-sm text-ta-grey-600">None</div>}
                    {b.list.map(({ c, days }) => (
                      <button key={c.id} type="button" onClick={() => openDoc({ kind: 'contract', id: c.id })}
                        className="mb-1.5 block w-full rounded-bar border border-ta-grey-150 px-2 py-1.5 text-left text-sm hover:bg-ta-tint-2">
                        <span className="id-text">{c.id}</span>
                        <div className="text-caption text-ta-grey-700">{supplier(c.supplierId)?.name} · {fmtDate(c.validTo)} · {days} days</div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <div className="col-span-4">
            <AgentCard title="Agent note · renewals">
              <p>
                {expiring60} contract{expiring60 === 1 ? '' : 's'} expire within 60 days. Start with the busiest suppliers so their invoices keep matching against valid rates.
                {' '}The Gulf Inland Haulage fuel surcharge (USD 310.00 per TEU) ends on 31 Dec 2026: confirm an extension or let it lapse.
              </p>
            </AgentCard>
          </div>

          <div className="col-span-12">
            <Card title="Volume-discount tiers reached or within 10%">
              <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                {tiers.map(({ c, next, tier, progressPct }) => (
                  <div key={c.id}>
                    <div className="flex items-center justify-between text-sm">
                      <span><span className="font-medium">{supplier(c.supplierId)?.name}</span> · {c.serviceType}</span>
                      {next
                        ? <span className="text-ta-grey-700">{fmtNum(c.volumeYtd)} / {fmtNum(next.fromQty)} {c.volumeUnit ?? ''} → {next.discountPct}%</span>
                        : <Chip><Dot className="bg-ta-green" />Tier reached · {tier.discountPct}% · {fmtNum(c.volumeYtd)} {c.volumeUnit ?? ''}</Chip>}
                    </div>
                    <ProgressBar className="mt-1" segments={[{ pct: progressPct, className: 'bg-ta-orange' }]} />
                  </div>
                ))}
                {tiers.length === 0 && <div className="text-sm text-ta-grey-600">No suppliers close to a tier.</div>}
              </div>
            </Card>
          </div>
        </div>
      </Section>
    </div>
  );
}
