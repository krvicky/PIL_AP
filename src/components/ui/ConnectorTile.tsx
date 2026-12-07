import clsx from 'clsx';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { fmtDateTime } from '../../format';
import type { Connector } from '../../types';
import { Dot } from './Chip';

const STATUS: Record<Connector['status'], { label: string; dot: string }> = {
  connected: { label: 'Connected', dot: 'bg-ta-green' },
  syncing: { label: 'Syncing', dot: 'bg-ta-orange' },
  error: { label: 'Needs attention', dot: 'bg-ta-orange-deep' },
  manual: { label: 'On demand', dot: 'bg-ta-grey-500' },
};

export function ConnectorTile({ connector, icon: Icon, receivedLabel = 'invoices received', action }: {
  connector: Connector; icon: LucideIcon; receivedLabel?: string; action?: ReactNode;
}) {
  const st = STATUS[connector.status];
  return (
    <div className="flex flex-col rounded-card border border-ta-grey-150 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-bar bg-ta-tint-2">
          <Icon size={18} strokeWidth={1.5} className="text-ta-orange" />
        </div>
        <span className="inline-flex items-center gap-1.5 text-sm text-ta-charcoal">
          <Dot className={st.dot} /> {st.label}
        </span>
      </div>
      <div className="mt-3 font-display text-md font-medium">{connector.name}</div>
      <div className="text-sm text-ta-grey-700">{connector.description}</div>
      <div className="mt-3 flex items-end justify-between">
        <div>
          <div className={clsx('num font-display text-xl font-medium text-ta-orange')}>{connector.received}</div>
          <div className="text-caption text-ta-grey-700">{receivedLabel}</div>
        </div>
        <div className="text-right text-caption text-ta-grey-700">
          Last sync<br />{fmtDateTime(connector.lastSync)}
        </div>
      </div>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
