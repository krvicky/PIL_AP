import clsx from 'clsx';
import { ChevronDown, ChevronRight, FileText, Info, ListChecks, Mail } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { COMPLETENESS_FIELDS, stageLabel, stageOutcome } from '../../data/checks';
import { RESPONSE_LABEL, responseFor } from '../../data/engine';
import { useStore } from '../../store/useStore';
import type { CheckOutcome, CheckResult, CheckStage } from '../../types';
import { AgentChip } from '../agent/Agent';
import { DocLink } from '../documents/DocumentModal';
import { Dot, OUTCOME_DOT, OutcomeChip } from '../ui';

/** How a completeness result reads for a single field. */
const FIELD_STATE: Record<CheckOutcome, string> = { pass: 'Present', fail: 'Missing', review: 'Missing · overridden', na: 'Not required', not_run: '' };

export function CheckStageSection({ stage, checks, children, defaultOpen, amount }: {
  stage: CheckStage; checks: CheckResult[]; children?: ReactNode; defaultOpen?: boolean;
  /** Invoice amount, for the escalation condition in the configured-response note. */
  amount?: number;
}) {
  const engine = useStore((s) => s.engine);
  const outcome = stageOutcome(checks);
  const [open, setOpen] = useState(defaultOpen ?? (outcome === 'fail' || outcome === 'review'));
  const relevant = checks.filter((c) => c.result !== 'na');
  const fieldChecks = relevant.filter((c) => COMPLETENESS_FIELDS.some((f) => `c-${f.field}` === c.id));
  const passed = relevant.filter((c) => c.result === 'pass').length;
  const notRun = outcome === 'not_run';
  const isCompleteness = stage === 'completeness';
  return (
    <div className={clsx('rounded-card border border-ta-grey-150 shadow-card', notRun ? 'bg-ta-grey-50' : 'bg-white')}>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <span className={clsx('font-display text-base font-medium', notRun && 'text-ta-grey-700')}>{stageLabel[stage]}</span>
        <span className="text-sm text-ta-grey-700">{notRun ? 'Waiting for completeness check' : `${passed}/${relevant.length} passed`}</span>
        <span className="ml-auto flex items-center gap-2">{!notRun && <AgentChip>Checked by agent</AgentChip>}<OutcomeChip outcome={outcome} /></span>
      </button>
      {open && (
        <div className="border-t border-ta-grey-200 px-4 py-3">
          {isCompleteness && (
            <div className="mb-3 flex items-center justify-between text-sm text-ta-grey-700">
              <span>{fieldChecks.length} fields required for this supplier type · {fieldChecks.filter((c) => c.result !== 'pass').length} missing</span>
              <span className="inline-flex cursor-help items-center gap-1 font-medium text-ta-charcoal" title="Set by your administrator in the Validation engine">
                <ListChecks size={13} /> Configured in Validation engine <Info size={13} className="text-ta-grey-600" />
              </span>
            </div>
          )}
          <ul className="space-y-2">
            {checks.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Dot className={clsx(OUTCOME_DOT[c.result], 'mt-1.5')} />
                <div>
                  <div className={clsx('text-base', (c.result === 'fail' || c.result === 'review') && 'font-semibold', c.result === 'not_run' && 'text-ta-grey-700')}>
                    {c.label}
                    {isCompleteness && (
                      <span className="ml-2 text-caption font-medium text-ta-grey-700">
                        {FIELD_STATE[c.result]}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-ta-grey-700">{c.reason}</div>
                  {(c.result === 'fail' || c.result === 'review') && amount !== undefined && (
                    <div className="mt-0.5 text-caption text-ta-grey-700">
                      Configured response: <span className="font-medium text-black">{RESPONSE_LABEL[responseFor(c, amount, engine)].toLowerCase()}</span>
                    </div>
                  )}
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
