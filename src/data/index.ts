import { auditEvents } from './auditEvents';
import { backgroundCases } from './cases';
import { backgroundContracts } from './contracts';
import { extraGoodsReceipts } from './goodsReceipts';
import { heroCases, heroContracts, heroPurchaseOrders, heroSpecs, heroSuppliers } from './heroes';
import { backgroundSpecs, buildInvoices } from './invoices';
import { backgroundPurchaseOrders } from './purchaseOrders';
import { contractConnectors, invoiceConnectors } from './sources';
import { backgroundSuppliers } from './suppliers';

function buildSeed() {
  const suppliers = [...heroSuppliers, ...backgroundSuppliers];
  const purchaseOrders = [...heroPurchaseOrders, ...backgroundPurchaseOrders];
  const contracts = [...heroContracts, ...backgroundContracts];
  // Hero invoices first, then background volume.
  const built = buildInvoices([...heroSpecs, ...backgroundSpecs], { suppliers, purchaseOrders });
  const sourceKey = { edi: 'EDI', email: 'Email', sharepoint: 'SharePoint', manual: 'Manual' } as const;
  return {
    suppliers,
    contracts,
    purchaseOrders,
    goodsReceipts: [...built.goodsReceipts, ...extraGoodsReceipts],
    invoices: built.invoices,
    cases: [...heroCases, ...backgroundCases],
    auditEvents,
    invoiceConnectors: invoiceConnectors.map((c) => ({
      ...c,
      received: built.invoices.filter((i) => i.source === sourceKey[c.id as keyof typeof sourceKey]).length,
    })),
    contractConnectors: contractConnectors.map((c) => ({
      ...c,
      received: contracts.filter((k) => `c-${k.source.toLowerCase().replace('sap ', '')}` === c.id).length,
    })),
  };
}

const SEED = buildSeed();

export function getSeed() {
  // Deep clone so the store never mutates the seed objects.
  return structuredClone(SEED);
}
export type SeedData = ReturnType<typeof getSeed>;
