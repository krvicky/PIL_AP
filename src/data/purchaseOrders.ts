import type { PurchaseOrder } from '../types';

export const backgroundPurchaseOrders: PurchaseOrder[] = [
  { id: '4500012111', supplierId: 'SUP-01', contractId: 'CTR-101', description: 'Terminal handling – Singapore Q4', currency: 'USD', value: 1_200_000, quantity: 12000, unit: 'move', consumedValue: 905_000, consumedQty: 9050, createdAt: '2026-10-01' },
  { id: '4500012112', supplierId: 'SUP-02', contractId: 'CTR-102', description: 'Terminal handling – Port Klang Q4', currency: 'USD', value: 800_000, quantity: 9000, unit: 'move', consumedValue: 712_000, consumedQty: 8010, createdAt: '2026-10-01' },
  { id: '4500012113', supplierId: 'SUP-03', contractId: 'CTR-103', description: 'Port agency – Jebel Ali FY26', currency: 'USD', value: 220_000, quantity: 140, unit: 'call', consumedValue: 171_000, consumedQty: 109, createdAt: '2026-03-01' },
  { id: '4500012114', supplierId: 'SUP-04', contractId: 'CTR-104', description: 'Bunker VLSFO – Singapore H2', currency: 'USD', value: 6_500_000, quantity: 10500, unit: 'MT', consumedValue: 5_980_000, consumedQty: 9770, createdAt: '2026-07-01' },
  { id: '4500012115', supplierId: 'SUP-05', contractId: 'CTR-105', description: 'Haulage Mombasa – Nairobi', currency: 'USD', value: 480_000, quantity: 400, unit: 'trip', consumedValue: 302_000, consumedQty: 252, createdAt: '2026-08-15' },
  { id: '4500012116', supplierId: 'SUP-06', contractId: 'CTR-106', description: 'Depot services – Qingdao', currency: 'USD', value: 150_000, quantity: 5000, unit: 'lift', consumedValue: 61_000, consumedQty: 2050, createdAt: '2026-09-01' },
  { id: '4500012117', supplierId: 'SUP-07', contractId: 'CTR-107', description: 'Feeder slots PKG – SIN', currency: 'USD', value: 900_000, quantity: 4500, unit: 'FEU', consumedValue: 640_000, consumedQty: 3150, createdAt: '2026-07-01' },
  { id: '4500012118', supplierId: 'SUP-08', contractId: 'CTR-108', description: 'Port agency – Mombasa FY26', currency: 'USD', value: 120_000, quantity: 90, unit: 'call', consumedValue: 112_500, consumedQty: 84, createdAt: '2026-01-05' },
  { id: '4500012119', supplierId: 'SUP-01', contractId: 'CTR-101', description: 'Reefer plug-in – Singapore Q4', currency: 'USD', value: 90_000, quantity: 2800, unit: 'day', consumedValue: 38_000, consumedQty: 1190, createdAt: '2026-10-01' },
  { id: '4500012120', supplierId: 'SUP-04', contractId: 'CTR-104', description: 'Bunker MGO – Singapore H2', currency: 'USD', value: 950_000, quantity: 1200, unit: 'MT', consumedValue: 410_000, consumedQty: 520, createdAt: '2026-07-01' },
  { id: '4500012121', supplierId: 'SUP-03', contractId: 'CTR-103', description: 'Husbandry – Jebel Ali', currency: 'USD', value: 30_000, quantity: 75, unit: 'event', consumedValue: 9_500, consumedQty: 25, createdAt: '2026-03-01' },
  { id: '4500012122', supplierId: 'SUP-02', contractId: 'CTR-102', description: 'Shifting on board – Port Klang', currency: 'USD', value: 45_000, quantity: 1000, unit: 'move', consumedValue: 21_000, consumedQty: 466, createdAt: '2026-10-01' },
];
