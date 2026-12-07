import { CHECK_STAGES, stageOutcome } from '../data/checks';
import type { Contract, Invoice, InvoiceStatus, PurchaseOrder } from '../types';
import type { StoreState } from './useStore';

export type QueueTab = 'needs_action' | 'payables_queue' | 'escalated';
export const QUEUE_TABS: { key: QueueTab; label: string }[] = [
  { key: 'needs_action', label: 'Needs action' },
  { key: 'payables_queue', label: 'Payables queue' },
  { key: 'escalated', label: 'Escalated to manager' },
];

export const statusLabel: Record<InvoiceStatus, string> = {
  processing: 'Processing',
  needs_action: 'Needs review',
  payables_queue: 'In payables queue',
  escalated: 'Escalated',
  sent_back: 'Sent back',
  rejected: 'Rejected',
};

export const countByStatus = (invoices: Invoice[], status: InvoiceStatus) =>
  invoices.filter((i) => i.status === status).length;

export const isAllPass = (inv: Invoice) => CHECK_STAGES.every((s) => stageOutcome(inv.checks[s]) === 'pass');

export const byId = <T extends { id: string }>(list: T[], id: string | undefined) => list.find((x) => x.id === id);

export function poBalance(po: PurchaseOrder, invoice?: Invoice) {
  const thisInvoice = invoice?.amount ?? 0;
  const remainingBefore = po.value - po.consumedValue;
  return {
    value: po.value,
    consumed: po.consumedValue,
    thisInvoice,
    remainingBefore,
    remainingAfter: remainingBefore - thisInvoice,
    consumedPct: (po.consumedValue / po.value) * 100,
    thisPct: (thisInvoice / po.value) * 100,
  };
}

export function currentTier(c: Contract) {
  const idx = c.discountTiers.findIndex((t) => c.volumeYtd >= t.fromQty && (t.toQty === null || c.volumeYtd < t.toQty));
  const tier = c.discountTiers[Math.max(idx, 0)];
  const next = c.discountTiers[idx + 1];
  return { tier, next, progressPct: next ? (c.volumeYtd / next.fromQty) * 100 : 100 };
}

import { DEMO_TODAY } from '../data/demoClock';
export { DEMO_TODAY };
/** Days until a date string (YYYY-MM-DD) from the demo "today". */
export const daysUntil = (iso: string) => Math.round((new Date(iso).getTime() - DEMO_TODAY.getTime()) / 86_400_000);

export const openCases = (s: Pick<StoreState, 'cases'>) => s.cases.filter((c) => !c.decision);

/** Hero invoices first (H1–H7 in order), then newest first. */
export const heroFirst = (a: Invoice, b: Invoice) =>
  (a.hero ?? 99) - (b.hero ?? 99) || b.receivedAt.localeCompare(a.receivedAt);


/** In the Payables queue and not yet paid. Paid history has left the queue. */
export const isOpenPayable = (inv: Invoice) => inv.status === 'payables_queue' && !inv.paidOn;

/** Who or what cleared an invoice to the Payables queue. */
export const clearedByLabel = (inv: Invoice) =>
  inv.clearedBy === 'agents' ? 'Agents, no human touch' : inv.clearedByName ?? (inv.clearedBy ? inv.clearedBy : '—');

/** Tab counts: the Payables tab counts unpaid invoices only. */
export const queueCount = (invoices: Invoice[], tab: QueueTab) =>
  tab === 'payables_queue' ? invoices.filter(isOpenPayable).length : countByStatus(invoices, tab);
