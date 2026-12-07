import clsx from 'clsx';
import { Download, Settings2, User } from 'lucide-react';
import { useMemo, useState } from 'react';
import { appNow } from '../../data/clock';
import { fmtDateTime } from '../../format';
import { fmtDuration } from '../../store/selectors';
import { invoiceTrail, trailCsv, trailSummary } from '../../store/trail';
import { useStore } from '../../store/useStore';
import type { AuditEvent, Invoice } from '../../types';
import { AgentMarker } from '../agent/Agent';
import { DocLink } from '../documents/DocumentModal';
import { Button } from '../ui';

type Filter = 'all' | 'agent' | 'human' | 'comments';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'agent', label: 'Agents' },
  { key: 'human', label: 'People' },
  { key: 'comments', label: 'Comments' },
];

/** Legend markers: agent = mint + robot glyph, human = pale yellow, system = grey. */
function Marker({ type }: { type: AuditEvent['actorType'] }) {
  if (type === 'agent') return <AgentMarker />;
  return (
    <span className={clsx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
      type === 'human' ? 'border-ta-yellow bg-ta-hitl' : 'border-ta-grey-400 bg-ta-manual')}>
      {type === 'human' ? <User size={12} className="text-ta-charcoal" /> : <Settings2 size={12} className="text-ta-charcoal" />}
    </span>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0">
      <div className="label-caps">{label}</div>
      <div className="num truncate text-md font-medium text-black">{value}</div>
      {sub && <div className="text-caption text-ta-grey-700">{sub}</div>}
    </div>
  );
}

/** Full audit trail of one invoice: summary strip, filter, CSV export and a vertical timeline (oldest first). */
export function AuditTrail({ invoice }: { invoice: Invoice }) {
  const events = useStore((s) => s.auditEvents);
  const [filter, setFilter] = useState<Filter>('all');
  const trail = useMemo(() => invoiceTrail(events, invoice.id), [events, invoice.id]);
  const summary = trailSummary(invoice, trail, appNow());
  const shown = trail
    .map((e, i) => ({ e, gapMs: i === 0 ? null : new Date(e.at).getTime() - new Date(trail[i - 1].at).getTime() }))
    .filter(({ e }) => filter === 'all' || (filter === 'comments' ? !!e.comment : e.actorType === filter));

  const exportCsv = () => {
    const blob = new Blob([trailCsv(trail)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-trail-${invoice.invoiceNo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-x-6 gap-y-3 rounded-card border border-ta-grey-150 bg-ta-grey-50 p-3">
        <Stat label="Received" value={fmtDateTime(summary.receivedAt)} sub={invoice.source} />
        <Stat label="Current status" value={summary.queue} />
        <Stat label="Total age" value={fmtDuration(summary.totalAgeMs)} />
        <Stat label="In this queue" value={fmtDuration(summary.inQueueMs)} />
        <Stat label="Agents vs people" value={`${fmtDuration(summary.agentMs)} / ${fmtDuration(summary.peopleMs)}`} sub="with agents / waiting on people" />
        <Stat label="Human touches" value={String(summary.humanTouches)} />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex gap-1.5">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" onClick={() => setFilter(f.key)}
              className={clsx('rounded-full border px-3 py-1 text-sm', filter === f.key ? 'border-ta-orange bg-ta-tint-2 font-medium text-black' : 'border-ta-grey-200 bg-white text-ta-grey-700 hover:border-ta-grey-400')}>
              {f.label}
            </button>
          ))}
        </div>
        <Button size="sm" variant="secondary" onClick={exportCsv}><Download size={14} /> Export audit trail</Button>
      </div>

      <ol className="mt-4">
        {shown.map(({ e, gapMs }, i) => (
          <li key={e.id} className="relative flex gap-3 pb-4">
            {i < shown.length - 1 && <span className="absolute left-3 top-6 h-full w-px bg-ta-grey-200" aria-hidden />}
            <Marker type={e.actorType} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3 text-caption text-ta-grey-700">
                <span>{fmtDateTime(e.at)} · <span className="font-medium text-black">{e.actor}</span></span>
                {gapMs !== null && <span className="whitespace-nowrap">+{fmtDuration(gapMs)} since previous</span>}
              </div>
              <div className="text-base font-medium">{e.action}</div>
              {e.detail && <div className="text-sm text-ta-grey-700">{e.detail}</div>}
              {e.comment && <div className="mt-1 border-l-2 border-ta-yellow bg-ta-grey-50 px-2 py-1 text-sm">“{e.comment}”</div>}
              {!!e.docs?.length && (
                <div className="mt-1 flex flex-wrap gap-x-3">
                  {e.docs.map((d) => <DocLink key={`${d.kind}-${d.id}`} doc={d}>{d.label ?? d.id}</DocLink>)}
                </div>
              )}
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="text-sm text-ta-grey-700">No entries for this filter.</li>}
      </ol>
    </div>
  );
}
