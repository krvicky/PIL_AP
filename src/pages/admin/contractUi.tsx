import { Chip, Dot } from '../../components/ui';
import type { ContractStatus } from '../../types';

const STYLE: Record<ContractStatus, { dot: string; label: string }> = {
  active: { dot: 'bg-ta-green', label: 'Active' },
  expiring: { dot: 'bg-ta-yellow', label: 'Expiring soon' },
  expired: { dot: 'bg-ta-orange-deep', label: 'Expired' },
  draft: { dot: 'bg-ta-grey-500', label: 'Draft' },
};

export function ContractStatusChip({ status }: { status: ContractStatus }) {
  return <Chip><Dot className={STYLE[status].dot} />{STYLE[status].label}</Chip>;
}
