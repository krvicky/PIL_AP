/**
 * Pure calculations for Manager › Insights. Everything is derived from the store's invoices,
 * suppliers, contracts and POs, so the dashboard always agrees with the seed and the hero invoices.
 * Months are grouped by invoice date.
 */
import { EXCEPTION_CATEGORIES, exceptionCategory, stageOutcome } from '../data/checks';
import { DEMO_TODAY, DEMO_TODAY_ISO, addDays, daysBetween } from '../data/demoClock';
import { supplierTypeLabel } from '../data/suppliers';
import type { Contract, ExceptionCategory, Invoice, InvoiceSourceType, PurchaseOrder, Supplier } from '../types';
import { currentTier, isOpenPayable } from './selectors';

export interface InsightsInput {
  invoices: Invoice[];
  suppliers: Supplier[];
  contracts: Contract[];
  purchaseOrders: PurchaseOrder[];
}

export const MONTHS = [
  { key: '2026-09', label: 'September 2026', short: 'Sep' },
  { key: '2026-10', label: 'October 2026', short: 'Oct' },
  { key: '2026-11', label: 'November 2026', short: 'Nov' },
  { key: '2026-12', label: 'December 2026 (month to date)', short: 'Dec' },
] as const;
export type MonthKey = (typeof MONTHS)[number]['key'];
export const DEFAULT_MONTH: MonthKey = '2026-11';

export const prevMonth = (m: MonthKey): MonthKey | undefined => MONTHS[MONTHS.findIndex((x) => x.key === m) - 1]?.key;
const monthEnd = (m: MonthKey) => (m === '2026-12' ? DEMO_TODAY.toISOString() : `${addDays(`${m}-28`, 4).slice(0, 7)}-01T00:00:00`);

export const inMonth = (inv: Invoice, m: string) => inv.invoiceDate.startsWith(m);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const groupSum = (list: Invoice[], key: (i: Invoice) => string) => {
  const m = new Map<string, number>();
  list.forEach((i) => m.set(key(i), (m.get(key(i)) ?? 0) + i.amount));
  return m;
};

/** Matched on the first pass: complete and 3-way clean without anyone intervening. */
export const firstPassMatch = (inv: Invoice) =>
  stageOutcome(inv.checks.completeness) === 'pass' && stageOutcome(inv.checks.threeWay) === 'pass';

export interface MonthStats {
  processed: number;
  value: number;
  touchlessRate: number;
  firstPassRate: number;
  cycleDays: number;
  openExceptions: number;
  overbilling: number;
  overbilledInvoices: number;
  duplicates: number;
  duplicateValue: number;
  byCategory: Record<ExceptionCategory, number>;
  bySupplier: Map<string, number>;
  byPort: Map<string, number>;
  byType: Map<string, number>;
  byChannel: Map<InvoiceSourceType, number>;
}

export function monthStats(input: InsightsInput, m: MonthKey): MonthStats {
  const all = input.invoices.filter((i) => inMonth(i, m));
  const done = all.filter((i) => i.status !== 'processing');
  const cleared = done.filter((i) => i.clearedAt);
  const end = monthEnd(m);
  const byCategory = Object.fromEntries(EXCEPTION_CATEGORIES.map((c) => [c, 0])) as Record<ExceptionCategory, number>;
  all.forEach((i) => { const c = exceptionCategory(i); if (c) byCategory[c]++; });
  const dups = all.filter((i) => exceptionCategory(i) === 'Duplicate');
  const supType = (id: string) => input.suppliers.find((s) => s.id === id)?.type;

  return {
    processed: done.length,
    value: sum(all.map((i) => i.amount)),
    touchlessRate: done.length ? done.filter((i) => i.clearedBy === 'agents').length / done.length : 0,
    firstPassRate: done.length ? done.filter(firstPassMatch).length / done.length : 0,
    cycleDays: cleared.length ? sum(cleared.map((i) => daysBetween(i.receivedAt, i.clearedAt!))) / cleared.length : 0,
    // Open at month end: received by then, had a finding, and not resolved by then.
    openExceptions: input.invoices.filter((i) =>
      i.receivedAt <= end && i.status !== 'processing' && exceptionCategory(i) && (!i.closedAt || i.closedAt > end)
      && !(i.clearedBy === 'agents')).length,
    overbilling: sum(all.map((i) => i.overbilledAmount ?? 0)),
    overbilledInvoices: all.filter((i) => i.overbilledAmount).length,
    duplicates: dups.length,
    duplicateValue: sum(dups.map((i) => i.amount)),
    byCategory,
    bySupplier: groupSum(all, (i) => i.supplierId),
    byPort: groupSum(all, (i) => i.port),
    byType: groupSum(all, (i) => supplierTypeLabel[supType(i.supplierId) ?? 'terminal']),
    byChannel: groupSum(all, (i) => i.source) as Map<InvoiceSourceType, number>,
  };
}

/** % change against the previous month; null when there is nothing to compare with. */
export const pctChange = (cur: number, prev: number | undefined) =>
  prev === undefined || prev === 0 ? null : (cur - prev) / Math.abs(prev);

/** Current vs previous month for a split chart. */
export function splitRows(cur: Map<string, number>, prev: Map<string, number> | undefined, order?: string[]) {
  const keys = order ?? [...new Set([...cur.keys(), ...(prev?.keys() ?? [])])].sort((a, b) => (cur.get(b) ?? 0) - (cur.get(a) ?? 0));
  return keys.map((name) => ({ name, current: cur.get(name) ?? 0, previous: prev?.get(name) ?? 0 }));
}

// ---------------------------------------------------------------- As of today

/** Open exceptions now, by age since receipt. */
export function exceptionAgeing(input: InsightsInput) {
  const open = input.invoices.filter((i) => i.status === 'needs_action' || i.status === 'escalated');
  const buckets = [
    { label: '0–2 days', min: 0, max: 2 },
    { label: '3–7 days', min: 3, max: 7 },
    { label: '8–14 days', min: 8, max: 14 },
    { label: '15+ days', min: 15, max: Infinity },
  ];
  return buckets.map((b) => {
    const list = open.filter((i) => { const d = Math.floor(daysBetween(i.receivedAt, DEMO_TODAY.toISOString())); return d >= b.min && d <= b.max; });
    return { name: b.label, count: list.length, value: sum(list.map((i) => i.amount)) };
  });
}

/** Unpaid invoices in the Payables queue by due date (payment terms 30 days). Windows are cumulative. */
export function cashView(input: InsightsInput) {
  const open = input.invoices.filter(isOpenPayable);
  const days = (i: Invoice) => daysBetween(DEMO_TODAY_ISO, i.dueDate);
  const row = (label: string, list: Invoice[]) => ({ label, count: list.length, value: sum(list.map((i) => i.amount)) });
  return [
    row('Overdue', open.filter((i) => days(i) < 0)),
    row('Due within 7 days', open.filter((i) => days(i) >= 0 && days(i) <= 7)),
    row('Due within 14 days', open.filter((i) => days(i) >= 0 && days(i) <= 14)),
    row('Due within 30 days', open.filter((i) => days(i) >= 0 && days(i) <= 30)),
  ];
}

export function expiringContracts(input: InsightsInput) {
  const live = input.contracts.filter((c) => c.status !== 'draft').map((c) => ({ c, days: Math.round(daysBetween(DEMO_TODAY_ISO, c.validTo)) }));
  return [30, 60, 90].map((limit, i) => ({
    label: ['0–30 days', '31–60 days', '61–90 days'][i],
    list: live.filter((x) => x.days >= 0 && x.days <= limit && x.days > (i === 0 ? -1 : [30, 60][i - 1])).sort((a, b) => a.days - b.days),
  }));
}

/** Run-rate forecast for each PO, with pending invoices that would exceed it. */
export function poForecast(input: InsightsInput) {
  return input.purchaseOrders.map((po) => {
    const months = Math.max(1, daysBetween(po.createdAt, DEMO_TODAY.toISOString()) / 30);
    const burn = po.consumedValue / months;
    const remaining = po.value - po.consumedValue;
    const monthsLeft = burn > 0 ? remaining / burn : Infinity;
    const runOut = new Date(DEMO_TODAY.getTime() + monthsLeft * 30 * 86_400_000);
    const pending = sum(input.invoices
      .filter((i) => i.poId === po.id && (i.status === 'needs_action' || i.status === 'escalated' || i.status === 'processing'))
      .map((i) => i.amount));
    return { po, burn, remaining, monthsLeft, runOut, pending, exceeded: pending > remaining };
  }).sort((a, b) => Number(b.exceeded) - Number(a.exceeded) || a.monthsLeft - b.monthsLeft);
}

/** Volume-discount tiers reached, or within 10% of the next tier. */
export function discountWatch(input: InsightsInput) {
  return input.contracts
    .filter((c) => c.status === 'active' || c.status === 'expiring')
    .map((c) => ({ c, ...currentTier(c) }))
    .filter((t) => (!t.next && t.tier.discountPct > 0) || (t.next && t.progressPct >= 90))
    .sort((a, b) => Number(!!a.next) - Number(!!b.next) || b.progressPct - a.progressPct);
}

