import type { GoodsReceipt } from '../types';

// Earlier receipts against background POs (receipts for seeded invoices are generated with the invoices).
export const extraGoodsReceipts: GoodsReceipt[] = [
  { id: 'GRN-69980', poId: '4500012111', docType: 'Terminal Departure Report', date: '2026-11-10', lines: [{ description: 'Discharge / load (20ft)', qty: 760, unit: 'move' }], port: 'Singapore', vessel: 'MV Coral Strait' },
  { id: 'GRN-69981', poId: '4500012114', docType: 'Bunker Delivery Note', date: '2026-11-12', lines: [{ description: 'VLSFO (Platts + premium)', qty: 600, unit: 'MT' }], port: 'Singapore', vessel: 'MV Equator Dawn' },
  { id: 'GRN-69982', poId: '4500012115', docType: 'Proof of Delivery', date: '2026-11-14', lines: [{ description: 'Mombasa – Nairobi (40ft)', qty: 30, unit: 'trip' }], port: 'Mombasa', vessel: 'MV Jade Horizon' },
  { id: 'GRN-69983', poId: '4500012117', docType: 'Feeder Loading Report', date: '2026-11-16', lines: [{ description: 'Slot Port Klang – Singapore (40ft)', qty: 210, unit: 'FEU' }], port: 'Port Klang', vessel: 'MV Straits Runner' },
];
