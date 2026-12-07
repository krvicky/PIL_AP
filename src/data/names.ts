/**
 * All supplier, vessel and people names in the demo are fictional placeholders.
 * Change them here; every screen and generated document reads from this file.
 */
export const SUPPLIER_NAMES = {
  // Scripted hero suppliers (H1–H7)
  'SUP-H1': 'Straits Terminal Services Pte Ltd',
  'SUP-H2': 'Klang Maritime Agencies Sdn Bhd',
  'SUP-H3': 'Gulf Inland Haulage LLC',
  'SUP-H4': 'Bay of Bengal Feeders Ltd',
  'SUP-H5': 'East Africa Container Depot Ltd',
  'SUP-H6': 'Shandong Ocean Agency Co Ltd',
  'SUP-H7': 'Lion City Marine Fuels Pte Ltd',
  // Background suppliers
  'SUP-01': 'Lion Gate Container Terminal',
  'SUP-02': 'Klang Bay Terminals Sdn Bhd',
  'SUP-03': 'Gulf Crescent Shipping Agency',
  'SUP-04': 'Straits Marine Fuels Pte Ltd',
  'SUP-05': 'Coastline Haulage Ltd',
  'SUP-06': 'Yellow Sea Container Depot',
  'SUP-07': 'Malacca Feeder Lines',
  'SUP-08': 'Kilindini Port Services',
} as const;
export type SupplierId = keyof typeof SUPPLIER_NAMES;

export const VESSELS = {
  // Hero vessels
  pacificMeridian: 'MV Pacific Meridian',
  pacificHarmony: 'MV Pacific Harmony',
  pacificCrest: 'MV Pacific Crest',
  pacificSummit: 'MV Pacific Summit',
  pacificHorizon: 'MV Pacific Horizon',
  bengalTrader: 'MV Bengal Trader', // feeder operator's own vessel (H4)
  // Background vessels
  seaMeridian: 'MV Sea Meridian',
  harborCrest: 'MV Harbor Crest',
  orientLumen: 'MV Orient Lumen',
  coralStrait: 'MV Coral Strait',
  equatorDawn: 'MV Equator Dawn',
  jadeHorizon: 'MV Jade Horizon',
  straitsRunner: 'MV Straits Runner',
} as const;

/** The shipping line that receives the invoices. */
export const BUYER = {
  name: 'Pacific Container Lines Pte Ltd',
  address: 'Accounts Payable, Singapore',
  apEmail: 'ap-invoices@pacificcontainerlines.example',
  procurementEmail: 'procurement@pacificcontainerlines.example',
};

export const PEOPLE = {
  headOfProcurement: 'A. Rahman, Head of Procurement',
  headOfDepartment: 'J. Lim, Head of Department (Equipment)',
  analyst: 'Priya Nair',
  manager: 'Daniel Ong',
  admin: 'Sam Lee',
};
