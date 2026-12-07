import { CHECK_STAGES, stageOutcome } from '../data/checks';
import type { Contract, Invoice, InvoiceStatus, PurchaseOrder } from '../types';
import type { StoreState } from './useStore';

export type QueueTab = 'needs_action' | 'on_hold' | 'escalated' | 'payables_queue';
export const QUEUE_TABS: { key: QueueTab; label: string }[] = [
  { key: 'needs_action', label: 'Needs action' },
  { key: 'on_hold', label: 'On hold' },
  { key: 'escalated', label: 'Escalated to manager' },
  { key: 'payables_queue', label: 'Payables queue' },
];

export const statusLabel: Record<InvoiceStatus, string> = {
  processing: 'Processing',
  needs_action: 'Needs review',
  on_hold: 'On hold',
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

import { TODAY } from '../data/clock';
export { TODAY };
/** Days until a date string (YYYY-MM-DD) from the demo "today". */
export const daysUntil = (iso: string) => Math.round((new Date(iso).getTime() - TODAY.getTime()) / 86_400_000);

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

// ---------------------------------------------------------------- Ageing

const HOUR = 3_600_000;
/** "2d 4h", "5h 12m", "8m". */
export function fmtDuration(ms: number) {
  if (!Number.isFinite(ms) || ms < 0) ms = 0;
  const m = Math.floor(ms / 60_000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m % 60}m`;
  if (m > 0) return `${m}m`;
  return `${Math.round(ms / 1000)}s`;
}
/** Ageing dot: amber and red after the days set in the Validation engine (defaults 3 and 7). */
export const ageDot = (ms: number, amberDays = 3, redDays = 7) =>
  (ms > redDays * 24 * HOUR ? 'bg-ta-orange-deep' : ms > amberDays * 24 * HOUR ? 'bg-ta-yellow' : null);
