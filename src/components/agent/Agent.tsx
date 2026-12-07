/**
 * The agent visual language. Mint (#C4FEE8) is used ONLY here, so mint always means
 * "this came from an agent". Never use bg-ta-agent / border-ta-agent anywhere else.
 */
import clsx from 'clsx';
import { Bot, FileText } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DocRef } from '../../types';
import { DocLink } from '../documents/DocumentModal';
import { Button } from '../ui';

export const AgentGlyph = ({ size = 16 }: { size?: number }) => (
  <Bot size={size} strokeWidth={1.75} className="shrink-0 text-ta-orange" aria-label="Agent" />
);

/** Full-width headline banner for an agent's verdict or narrative. */
export function AgentBanner({ headline, narration = [], evidence, slim, className, children }: {
  headline: ReactNode; narration?: ReactNode[]; evidence?: DocRef; slim?: boolean; className?: string; children?: ReactNode;
}) {
  return (
    <div className={clsx('flex gap-3 rounded-card border border-ta-agent bg-ta-agent', slim ? 'items-center px-4 py-2' : 'px-4 py-3', className)}>
      <span className={slim ? '' : 'mt-0.5'}><AgentGlyph size={slim ? 16 : 18} /></span>
      <div className="min-w-0 flex-1">
        <div className={clsx('font-semibold text-black', slim ? 'text-base' : 'text-md')}>{headline}</div>
        {!slim && narration.map((n, i) => <p key={i} className="text-base text-black">{n}</p>)}
        {children}
      </div>
      {evidence && (
        <span className="shrink-0 self-center">
          <DocLink doc={evidence}><FileText size={13} /> View evidence</DocLink>
        </span>
      )}
    </div>
  );
}

/** Small inline marker, e.g. "Checked by agent". */
export function AgentChip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-bar bg-ta-agent px-1.5 py-0.5 text-caption text-black', className)}>
      <AgentGlyph size={12} />
      {children}
    </span>
  );
}

/** Mint-bordered card for something an agent drafted. Confirm/Edit appear only when handlers are given. */
export function AgentCard({ title, children, onConfirm, onEdit, confirmLabel = 'Confirm', className }: {
  title: ReactNode; children: ReactNode; onConfirm?: () => void; onEdit?: () => void; confirmLabel?: string; className?: string;
}) {
  return (
    <div className={clsx('overflow-hidden rounded-card border-2 border-ta-agent bg-white', className)}>
      <div className="flex items-center gap-2 bg-ta-agent px-3 py-1.5 text-sm font-semibold text-black">
        <AgentGlyph size={14} /> {title}
      </div>
      <div className="px-3 py-3 text-base">{children}</div>
      {(onConfirm || onEdit) && (
        <div className="flex gap-2 border-t border-ta-grey-150 px-3 py-2">
          {onConfirm && <Button size="sm" onClick={onConfirm}>{confirmLabel}</Button>}
          {onEdit && <Button size="sm" variant="secondary" onClick={onEdit}>Edit</Button>}
        </div>
      )}
    </div>
  );
}

/** One-line legend for the top bar. */
export function AgentLegend() {
  return (
    <span className="inline-flex items-center gap-1.5 text-caption text-ta-grey-700">
      <span className="inline-flex h-4 w-6 items-center justify-center rounded-[2px] bg-ta-agent"><AgentGlyph size={11} /></span>
      = produced by an agent
    </span>
  );
}

/** Timeline marker for an agent entry (mint with the robot glyph). */
export function AgentMarker() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ta-agent bg-ta-agent">
      <AgentGlyph size={13} />
    </span>
  );
}
