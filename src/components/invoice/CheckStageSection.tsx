import clsx from 'clsx';
import { ChevronDown, ChevronRight, FileText, Mail } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { stageLabel, stageOutcome } from '../../data/checks';
import type { CheckResult, CheckStage } from '../../types';
import { DocLink } from '../documents/DocumentModal';
import { Dot, OUTCOME_DOT, OutcomeChip } from '../ui';

export function CheckStageSection({ stage, checks, children, defaultOpen }: {
  stage: CheckStage; checks: CheckResult[]; children?: ReactNode; defaultOpen?: boolean;
}) {
  const outcome = stageOutcome(checks);
  const [open, setOpen] = useState(defaultOpen ?? (outcome === 'fail' || outcome === 'review'));
  const relevant = checks.filter((c) => c.result !== 'na');
  const passed = relevant.filter((c) => c.result === 'pass').length;
  const notRun = outcome === 'not_run';
  return (
    <div className={clsx('rounded-card border border-ta-grey-200', notRun ? 'bg-ta-grey-50' : 'bg-white')}>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <span className="rounded-[2px] border border-ta-charcoal bg-ta-agent px-1.5 font-diagram text-[11px]">Agent</span>
        <span className={clsx('font-display text-[15px] font-medium', notRun && 'text-ta-grey-700')}>{stageLabel[stage]}</span>
        <span className="text-[13px] text-ta-grey-700">{notRun ? 'Waiting for completeness check' : `${passed}/${relevant.length} passed`}</span>
        <span className="ml-auto"><OutcomeChip outcome={outcome} /></span>
      </button>
      {open && (
        <div className="border-t border-ta-grey-200 px-4 py-3">
          <ul className="space-y-2">
            {checks.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Dot className={clsx(OUTCOME_DOT[c.result], 'mt-1.5')} />
                <div>
                  <div className={clsx('text-[14px]', (c.result === 'fail' || c.result === 'review') && 'font-bold', c.result === 'not_run' && 'text-ta-grey-700')}>
                    {c.label}
                  </div>
                  <div className="text-[13px] text-ta-grey-700">{c.reason}</div>
                  {c.evidence?.map((e) => (
                    <DocLink key={e.id} doc={e}>
                      {e.kind === 'approval_email' ? <Mail size={13} /> : <FileText size={13} />} {e.label ?? 'View document'}
                    </DocLink>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {children && !notRun && <div className="mt-4">{children}</div>}
        </div>
      )}
    </div>
  );
}
