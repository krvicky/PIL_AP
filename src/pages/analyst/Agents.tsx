import clsx from 'clsx';
import { ArrowRight, Bot, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, HeaderBar, Legend, PageHeader, Panel } from '../../components/ui';
import { stageLabel } from '../../data/checks';
import { fmtTime } from '../../format';
import { PIPELINE_STAGES, useStore } from '../../store/useStore';
import type { PipelineStage } from '../../types';

const LABEL: Record<PipelineStage, string> = { ingest: 'Ingest', ...stageLabel };
const BLURB: Record<PipelineStage, string> = {
  ingest: 'Reads EDI, email and SharePoint',
  completeness: 'Fields, PO and receipt refs',
  contract: 'Rates, discounts, approvals',
  threeWay: 'PO ↔ receipt ↔ invoice',
  pattern: 'Duplicates, spikes, bank changes',
};
const TICK_MS = 2500;

function StageBox({ title, sub, count, tone }: { title: string; sub: string; count: number; tone: 'agent' | 'hitl' | 'manual' }) {
  return (
    <div className={clsx('flex h-full w-full flex-col rounded-bar border px-3 py-3 font-diagram text-black',
      tone === 'agent' && 'border-ta-brown bg-ta-agent', tone === 'hitl' && 'border-ta-brown bg-ta-hitl', tone === 'manual' && 'border-ta-brown bg-ta-manual')}>
      <div className="flex items-center gap-1.5 text-[13px] font-bold">
        {tone === 'agent' && <Bot size={14} className="text-ta-orange" />}{title}
      </div>
      <div className="text-[12px]">{sub}</div>
      <div className="mt-auto pt-2 font-display text-[30px] font-medium leading-none">{count}</div>
    </div>
  );
}

const Arrow = () => <ArrowRight size={22} strokeWidth={2.5} className="shrink-0 text-ta-orange" />;

export function Agents() {
  const pipeline = useStore((s) => s.pipeline);
  const tick = useStore((s) => s.tickPipeline);
  const [running, setRunning] = useState(true);

  // Warm up so the board is not empty on first view.
  useEffect(() => {
    if (useStore.getState().pipeline.items.length === 0) for (let i = 0; i < 6; i++) tick();
  }, [tick]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(tick, TICK_MS);
    return () => clearInterval(t);
  }, [running, tick]);

  const count = (st: PipelineStage) => pipeline.items.filter((i) => i.stage === st).length;

  return (
    <div>
      <PageHeader
        title="Agents at work"
        subtitle="Live view of incoming invoices moving through the agent checks."
        actions={
          <Button variant="secondary" onClick={() => setRunning(!running)}>
            {running ? <><Pause size={16} /> Pause</> : <><Play size={16} /> Resume</>}
          </Button>
        }
      />
      <div className="rounded-hero border-2 border-ta-brown p-5">
        <div className="mb-4 flex items-center justify-between">
          <span className="font-diagram text-[13px] font-bold">Agentic invoice audit pipeline</span>
          <Legend />
        </div>
        <div className="flex h-[210px] items-stretch gap-2">
          {PIPELINE_STAGES.map((st, i) => (
            <div key={st} className="flex min-w-0 flex-1 items-center gap-2">
              <StageBox title={`${i + 1}. ${LABEL[st]}`} sub={BLURB[st]} count={count(st)} tone="agent" />
              <Arrow />
            </div>
          ))}
          <div className="flex w-[170px] shrink-0 flex-col gap-2">
            <StageBox title="Payment queue" sub="All checks passed" count={pipeline.passed} tone="manual" />
            <StageBox title="Analyst review" sub="Flagged by an agent" count={pipeline.flagged} tone="hitl" />
          </div>
        </div>
      </div>

      <div className="mt-6">
        <HeaderBar tier="secondary" className="mb-3">Live activity</HeaderBar>
        <Panel className="h-[300px] overflow-y-auto">
          <ul>
            {pipeline.feed.map((e) => (
              <li key={e.id} className="flex items-center gap-3 border-b border-ta-grey-150 px-4 py-2 text-[14px] last:border-0">
                <span className="w-16 shrink-0 text-[12px] text-ta-grey-600">{fmtTime(e.at)}</span>
                <span className="w-[150px] shrink-0 rounded-[2px] border border-ta-charcoal bg-ta-agent px-1.5 font-diagram text-[11px]">{e.actor}</span>
                <span>{e.message}</span>
              </li>
            ))}
            {pipeline.feed.length === 0 && <li className="px-4 py-6 text-ta-grey-600">Waiting for invoices…</li>}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
