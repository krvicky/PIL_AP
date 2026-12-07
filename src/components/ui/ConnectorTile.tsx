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
    <div className="flex flex-col rounded-card bg-ta-grey-100 p-4">
      <div className="flex items-start justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-bar bg-white">
          <Icon size={18} strokeWidth={1.5} className="text-ta-orange" />
        </div>
        <span className="inline-flex items-center gap-1.5 text-[13px] text-ta-charcoal">
          <Dot className={st.dot} /> {st.label}
        </span>
      </div>
      <div className="mt-3 font-display text-[17px] font-medium">{connector.name}</div>
      <div className="text-[13px] text-ta-grey-700">{connector.description}</div>
      <div className="mt-3 flex items-end justify-between">
        <div>
          <div className={clsx('font-display text-2xl font-medium text-ta-orange')}>{connector.received}</div>
          <div className="text-[12px] text-ta-charcoal">{receivedLabel}</div>
        </div>
        <div className="text-right text-[12px] text-ta-grey-700">
          Last sync<br />{fmtDateTime(connector.lastSync)}
        </div>
      </div>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
