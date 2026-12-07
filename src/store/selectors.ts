import { CHECK_STAGES, stageOutcome } from '../data/checks';
import type { Contract, Invoice, InvoiceStatus, PurchaseOrder } from '../types';
import type { StoreState } from './useStore';

export type QueueTab = 'needs_action' | 'payment_queue' | 'escalated';
export const QUEUE_TABS: { key: QueueTab; label: string }[] = [
  { key: 'needs_action', label: 'Needs action' },
  { key: 'payment_queue', label: 'Payment queue' },
  { key: 'escalated', label: 'Escalated to manager' },
];

export const statusLabel: Record<InvoiceStatus, string> = {
  processing: 'Processing',
  needs_action: 'Needs review',
  payment_queue: 'Passed',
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

/** Days until a date string (YYYY-MM-DD) from the demo "today". */
export const DEMO_TODAY = new Date('2026-12-07T10:00:00');
export const daysUntil = (iso: string) => Math.round((new Date(iso).getTime() - DEMO_TODAY.getTime()) / 86_400_000);

export const openCases = (s: Pick<StoreState, 'cases'>) => s.cases.filter((c) => !c.decision);

/** Hero invoices first (H1–H7 in order), then newest first. */
export const heroFirst = (a: Invoice, b: Invoice) =>
  (a.hero ?? 99) - (b.hero ?? 99) || b.receivedAt.localeCompare(a.receivedAt);

export const CLEARED_BY_LABEL: Record<NonNullable<Invoice['clearedBy']>, string> = {
  agents: 'Cleared by agents, no human touch',
  analyst: 'Approved by analyst',
  manager: 'Approved by manager',
};
