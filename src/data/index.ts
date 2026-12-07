import type { Invoice } from '../types';
import { DEFAULT_RULES } from './checkRules';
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
  // Connector counts = invoices received this month (December) per channel.
  const thisMonth = built.invoices.filter((i) => i.receivedAt.startsWith('2026-12'));
  const goodsReceipts = [...built.goodsReceipts, ...extraGoodsReceipts];
  const trail = seedAuditTrail({ invoices: built.invoices, cases, suppliers, goodsReceipts });
  // Time in the current queue starts at the last queue move in each trail.
  const invoices: Invoice[] = built.invoices.map((i) => ({ ...i, statusSince: trail.statusSince.get(i.id) ?? i.receivedAt }));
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
    /** Admin › Check rules: which fields the Completeness check requires per supplier type. */
    checkRules: structuredClone(DEFAULT_RULES),
    rulesChangedBy: 'System defaults',
    rulesChangedAt: '2026-11-01T09:00:00',
  };
}

const SEED = buildSeed();

export function getSeed() {
  // Deep clone so the store never mutates the seed objects.
  return structuredClone(SEED);
}
export type SeedData = ReturnType<typeof getSeed>;
