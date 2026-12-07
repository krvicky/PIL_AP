import type { Invoice } from '../types';
import { contextFor, decide, DEFAULT_ENGINE, evaluateChecks, suggestFor } from './engine';
import { seedAuditTrail } from './audit';
import { backgroundCases } from './cases';
import { backgroundContracts } from './contracts';
import { extraGoodsReceipts } from './goodsReceipts';
import { heroCases, heroContracts, heroPurchaseOrders, heroSpecs, heroSuppliers } from './heroes';
import { buildHistorySpecs } from './history';
import { backgroundSpecs, buildInvoices } from './invoices';
import { backgroundPurchaseOrders } from './purchaseOrders';
import { contractConnectors, invoiceConnectors } from './sources';
import { backgroundSuppliers } from './suppliers';

function buildSeed() {
  const suppliers = [...heroSuppliers, ...backgroundSuppliers];
  const purchaseOrders = [...heroPurchaseOrders, ...backgroundPurchaseOrders];
  const contracts = [...heroContracts, ...backgroundContracts];
  const cases = [...heroCases, ...backgroundCases];
  // Hero invoices first, then background volume, then generated Sep–Nov history.
  const built = buildInvoices(
    [...heroSpecs, ...backgroundSpecs, ...buildHistorySpecs(suppliers, contracts, purchaseOrders)],
    { suppliers, purchaseOrders },
  );
  // Open invoices are judged by the Validation engine (default settings). Cleared ones and history keep their recorded checks.
  const engineInput = { invoices: built.invoices, suppliers, purchaseOrders, contracts };
  const judged: Invoice[] = built.invoices.map((inv) => {
    if (inv.historical || !['needs_action', 'on_hold', 'escalated'].includes(inv.status)) return inv;
    const ctx = contextFor(engineInput, inv, DEFAULT_ENGINE);
    if (!ctx) return inv;
    const { checks, deferred } = evaluateChecks(inv, ctx);
    return { ...inv, checks, deferredChecks: deferred, suggestedAction: suggestFor(inv, decide(inv, checks, DEFAULT_ENGINE), ctx.supplier) };
  });
  // Connector counts = invoices received this month (December) per channel.
  const thisMonth = judged.filter((i) => i.receivedAt.startsWith('2026-12'));
  const goodsReceipts = [...built.goodsReceipts, ...extraGoodsReceipts];
  const trail = seedAuditTrail({ invoices: judged, cases, suppliers, goodsReceipts });
  // Time in the current queue starts at the last queue move in each trail.
  const invoices: Invoice[] = judged.map((i) => ({ ...i, statusSince: trail.statusSince.get(i.id) ?? i.receivedAt }));
  const sourceKey = { edi: 'EDI', email: 'Email', sharepoint: 'SharePoint', manual: 'Manual' } as const;
  return {
    suppliers,
    contracts,
    purchaseOrders,
    goodsReceipts,
    invoices,
    cases,
    auditEvents: trail.events,
    invoiceConnectors: invoiceConnectors.map((c) => ({
      ...c,
      received: thisMonth.filter((i) => i.source === sourceKey[c.id as keyof typeof sourceKey]).length,
    })),
    contractConnectors: contractConnectors.map((c) => ({
      ...c,
      received: contracts.filter((k) => `c-${k.source.toLowerCase().replace('sap ', '')}` === c.id).length,
    })),
    /** Which incoming invoice each connector delivers next on "Sync now". */
    incomingCursor: {} as Record<string, number>,
    /** Seeded "last visit" for the analyst banner; fixed so the queue banner is stable. */
    analystLastVisit: '2026-12-01T00:00:00',
    /** Admin › Validation engine: checks, thresholds, responses and the mandatory-field matrix. */
    engine: structuredClone(DEFAULT_ENGINE),
    engineChangedBy: 'System defaults',
    engineChangedAt: '2026-11-01T09:00:00',
  };
}

const SEED = buildSeed();

export function getSeed() {
  // Deep clone so the store never mutates the seed objects.
  return structuredClone(SEED);
}
export type SeedData = ReturnType<typeof getSeed>;
