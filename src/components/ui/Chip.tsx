import clsx from 'clsx';
import { FolderOpen, Mail, Network, Upload } from 'lucide-react';
import type { ReactNode } from 'react';
import { stageShort } from '../../data/checks';
import { statusLabel } from '../../store/selectors';
import type { CheckOutcome, CheckStage, InvoiceSourceType, InvoiceStatus } from '../../types';

/** Guide §4.4 neutral chip. */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-ta-grey-100 px-2.5 py-0.5 text-sm font-medium text-black', className)}>
      {children}
    </span>
  );
}

/** Guide §2.4 status mapping. */
export const STATUS_DOT: Record<InvoiceStatus, string> = {
  payables_queue: 'bg-ta-green',
  needs_action: 'bg-ta-yellow',
  on_hold: 'bg-ta-grey-500',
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
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-ta-grey-150 bg-white px-2 py-0.5 text-caption font-medium text-ta-grey-700">
      <Dot className={OUTCOME_DOT[outcome]} />
      {stageShort[stage]}
    </span>
  );
}

/** The four check stages as a compact 2×2 grid, so they read as one unit without taking a wide column. */
export function CheckStrip({ items }: { items: { stage: CheckStage; outcome: CheckOutcome }[] }) {
  return (
    <span className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5">
      {items.map(({ stage, outcome }) => (
        <span key={stage} title={`${stageShort[stage]}: ${OUTCOME_LABEL[outcome]}`}
          className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap text-sm', outcome === 'review' || outcome === 'fail' ? 'font-medium text-black' : 'text-ta-grey-700')}>
          <Dot className={OUTCOME_DOT[outcome]} />
          {stageShort[stage]}
        </span>
      ))}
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

