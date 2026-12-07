import clsx from 'clsx';
import { FolderOpen, Mail, Network, Upload } from 'lucide-react';
import type { ReactNode } from 'react';
import { stageShort } from '../../data/checks';
import { statusLabel } from '../../store/selectors';
import type { CheckOutcome, CheckStage, InvoiceSourceType, InvoiceStatus } from '../../types';

/** Guide §4.4 neutral chip. */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-bar bg-ta-grey-150 px-2 py-0.5 text-[13px] text-black', className)}>
      {children}
    </span>
  );
}

/** Guide §2.4 status mapping. */
export const STATUS_DOT: Record<InvoiceStatus, string> = {
  payment_queue: 'bg-ta-green',
  needs_action: 'bg-ta-yellow',
  processing: 'bg-ta-orange',
  escalated: 'bg-ta-orange-deep',
  rejected: 'bg-ta-orange-deep',
  sent_back: 'bg-ta-grey-500',
};
export const OUTCOME_DOT: Record<CheckOutcome, string> = {
  pass: 'bg-ta-green',
  review: 'bg-ta-yellow',
  fail: 'bg-ta-orange-deep',
  na: 'bg-ta-grey-300',
  not_run: 'bg-ta-grey-500',
};
export const OUTCOME_LABEL: Record<CheckOutcome, string> = { pass: 'Pass', review: 'Needs review', fail: 'Fail', na: 'Not required', not_run: 'Not run' };

export function Dot({ className }: { className: string }) {
  return <span className={clsx('inline-block h-2 w-2 shrink-0 rounded-full', className)} />;
}

export function StatusChip({ status }: { status: InvoiceStatus }) {
  return (
    <Chip>
      <Dot className={STATUS_DOT[status]} />
      {statusLabel[status]}
    </Chip>
  );
}

export function OutcomeChip({ outcome, label }: { outcome: CheckOutcome; label?: string }) {
  return (
    <Chip>
      <Dot className={OUTCOME_DOT[outcome]} />
      {label ?? OUTCOME_LABEL[outcome]}
    </Chip>
  );
}

/** One chip per check stage in the queue table. */
export function CheckChip({ stage, outcome }: { stage: CheckStage; outcome: CheckOutcome }) {
  return (
    <span title={`${stageShort[stage]}: ${OUTCOME_LABEL[outcome]}`}
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-bar border border-ta-grey-200 bg-white px-1.5 py-0.5 text-[12px] text-ta-grey-700">
      <Dot className={OUTCOME_DOT[outcome]} />
      {stageShort[stage]}
    </span>
  );
}

const SOURCE_ICON = { EDI: Network, Email: Mail, SharePoint: FolderOpen, Manual: Upload };
export function SourceBadge({ source }: { source: InvoiceSourceType }) {
  const Icon = SOURCE_ICON[source];
  return (
    <Chip>
      <Icon size={12} strokeWidth={1.5} className="text-ta-charcoal" />
      {source}
    </Chip>
  );
}

/** Process legend chips (guide §2.3). */
export const LEGEND = {
  agent: { label: 'Agent action', className: 'bg-ta-agent' },
  hitl: { label: 'Human-in-the-loop', className: 'bg-ta-hitl' },
  manual: { label: 'Manual', className: 'bg-ta-manual' },
} as const;
export function Legend({ items = ['agent', 'hitl', 'manual'] }: { items?: (keyof typeof LEGEND)[] }) {
  return (
    <div className="flex items-center gap-4 font-diagram text-[12px] text-black">
      {items.map((k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          <span className={clsx('inline-block h-3 w-5 rounded-[2px] border border-ta-charcoal', LEGEND[k].className)} />
          {LEGEND[k].label}
        </span>
      ))}
    </div>
  );
}
