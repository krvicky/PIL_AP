import type { Contract } from '../types';

export const backgroundContracts: Contract[] = [
  {
    id: 'CTR-101', supplierId: 'SUP-01', serviceType: 'Terminal handling', currency: 'USD',
    validFrom: '2026-01-01', validTo: '2027-12-31', status: 'active', source: 'SAP Ariba', volumeYtd: 41200,
    rateCard: [
      { item: 'Discharge / load (20ft)', unit: 'move', rate: 82, currency: 'USD' },
      { item: 'Discharge / load (40ft)', unit: 'move', rate: 118, currency: 'USD' },
      { item: 'Reefer plug-in', unit: 'day', rate: 32, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 30000, discountPct: 0 },
      { fromQty: 30000, toQty: 50000, discountPct: 3 },
      { fromQty: 50000, toQty: null, discountPct: 5 },
    ],
    amendments: [
      { id: 'AM-1011', date: '2026-04-15', summary: 'Reefer plug-in rate cut from USD 35 to USD 32 per day', docType: 'addendum', docRef: 'Addendum 01 – CTR-101.pdf', title: 'Addendum 01 – CTR-101', body: ['With effect from 15 April 2026 the reefer plug-in rate is USD 32.00 per container per day.'] },
    ],
    tempRateApprovals: [
      { id: 'TRA-1011', item: 'Discharge / load (40ft)', rate: 126, validFrom: '2026-11-01', validTo: '2026-12-31', reason: 'Peak season', approvedBy: 'R. Tan (Procurement)', docType: 'email', docRef: 'Email – Peak season surcharge approval', title: 'Email – Peak season surcharge approval', subject: 'Peak season surcharge approval', body: ['Approved: 40ft move at USD 126 for Nov–Dec peak season only. Revert to contract rate from 1 Jan.'] },
    ],
  },
  {
    id: 'CTR-102', supplierId: 'SUP-02', serviceType: 'Terminal handling', currency: 'USD',
    validFrom: '2025-07-01', validTo: '2027-01-31', status: 'expiring', source: 'Oracle', volumeYtd: 27600,
    rateCard: [
      { item: 'Discharge / load (20ft)', unit: 'move', rate: 74, currency: 'USD' },
      { item: 'Discharge / load (40ft)', unit: 'move', rate: 106, currency: 'USD' },
      { item: 'Shifting on board', unit: 'move', rate: 45, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 25000, discountPct: 0 },
      { fromQty: 25000, toQty: 40000, discountPct: 2.5 },
      { fromQty: 40000, toQty: null, discountPct: 4 },
    ],
    amendments: [
      { id: 'AM-1021', date: '2025-12-01', summary: 'Added shifting-on-board rate', docType: 'addendum', docRef: 'Addendum 02 – CTR-102.pdf', title: 'Addendum 02 – CTR-102', body: ['Shifting on board is charged at USD 45 per move.'] },
      { id: 'AM-1022', date: '2026-06-20', summary: 'Volume tier 2 lowered from 30,000 to 25,000 moves', docType: 'email', docRef: 'Email – Tier revision agreed', title: 'Email – Tier revision agreed', subject: 'Tier revision agreed', body: ['We confirm tier 2 starts at 25,000 moves for the remaining contract term.'] },
    ],
    tempRateApprovals: [],
  },
  {
    id: 'CTR-103', supplierId: 'SUP-03', serviceType: 'Port agency', currency: 'USD',
    validFrom: '2026-03-01', validTo: '2027-02-28', status: 'active', source: 'Email', volumeYtd: 118,
    rateCard: [
      { item: 'Agency fee per call', unit: 'call', rate: 1450, currency: 'USD' },
      { item: 'Husbandry (crew change)', unit: 'event', rate: 380, currency: 'USD' },
      { item: 'Documentation', unit: 'call', rate: 160, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 100, discountPct: 0 },
      { fromQty: 100, toQty: 150, discountPct: 5 },
      { fromQty: 150, toQty: null, discountPct: 8 },
    ],
    amendments: [],
    tempRateApprovals: [
      { id: 'TRA-1031', item: 'Agency fee per call', rate: 1600, validFrom: '2026-08-01', validTo: '2026-10-31', reason: 'Peak season', approvedBy: 'M. Haddad (Ops)', docType: 'email', docRef: 'Email – Ramadan / peak congestion fee', title: 'Email – Ramadan / peak congestion fee', subject: 'Ramadan / peak congestion fee', body: ['Temporary agency fee of USD 1,600 per call approved until 31 Oct 2026.'] },
    ],
  },
  {
    id: 'CTR-104', supplierId: 'SUP-04', serviceType: 'Bunker supply', currency: 'USD',
    validFrom: '2026-01-01', validTo: '2026-12-31', status: 'expiring', source: 'Icertis', volumeYtd: 18400,
    rateCard: [
      { item: 'VLSFO (Platts + premium)', unit: 'MT', rate: 612, currency: 'USD' },
      { item: 'MGO (Platts + premium)', unit: 'MT', rate: 784, currency: 'USD' },
      { item: 'Barge delivery', unit: 'delivery', rate: 950, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 15000, discountPct: 0 },
      { fromQty: 15000, toQty: 25000, discountPct: 1 },
      { fromQty: 25000, toQty: null, discountPct: 1.5 },
    ],
    amendments: [
      { id: 'AM-1041', date: '2026-05-02', summary: 'Barge delivery fee fixed at USD 950', docType: 'addendum', docRef: 'Addendum 01 – CTR-104.pdf', title: 'Addendum 01 – CTR-104', body: ['Barge delivery fee is fixed at USD 950 per stem irrespective of quantity.'] },
    ],
    tempRateApprovals: [],
  },
  {
    id: 'CTR-105', supplierId: 'SUP-05', serviceType: 'Inland haulage', currency: 'USD',
    validFrom: '2026-02-01', validTo: '2027-01-31', status: 'expiring', source: 'SharePoint', volumeYtd: 2150,
    rateCard: [
      { item: 'Mombasa – Nairobi (40ft)', unit: 'trip', rate: 1180, currency: 'USD' },
      { item: 'Mombasa – Nairobi (20ft)', unit: 'trip', rate: 920, currency: 'USD' },
      { item: 'Waiting time', unit: 'hour', rate: 25, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 2000, discountPct: 0 },
      { fromQty: 2000, toQty: 3000, discountPct: 2 },
      { fromQty: 3000, toQty: null, discountPct: 4 },
    ],
    amendments: [
      { id: 'AM-1051', date: '2026-07-10', summary: 'Fuel adjustment clause added (±5% cap)', docType: 'addendum', docRef: 'Addendum 01 – CTR-105.pdf', title: 'Addendum 01 – CTR-105', body: ['A fuel adjustment of up to ±5% may apply, notified 30 days in advance.'] },
    ],
    tempRateApprovals: [],
  },
  {
    id: 'CTR-106', supplierId: 'SUP-06', serviceType: 'Depot storage & M&R', currency: 'USD',
    validFrom: '2026-01-01', validTo: '2027-06-30', status: 'active', source: 'SAP Ariba', volumeYtd: 8800,
    rateCard: [
      { item: 'Storage (per TEU per day)', unit: 'TEU-day', rate: 2.5, currency: 'USD' },
      { item: 'Lift on / lift off', unit: 'lift', rate: 28, currency: 'USD' },
      { item: 'Container washing', unit: 'unit', rate: 18, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 10000, discountPct: 0 },
      { fromQty: 10000, toQty: null, discountPct: 3 },
    ],
    amendments: [],
    tempRateApprovals: [],
  },
  {
    id: 'CTR-107', supplierId: 'SUP-07', serviceType: 'Feeder slot charter', currency: 'USD',
    validFrom: '2026-04-01', validTo: '2027-03-31', status: 'active', source: 'Oracle', volumeYtd: 6400,
    rateCard: [
      { item: 'Slot Port Klang – Singapore (20ft)', unit: 'TEU', rate: 140, currency: 'USD' },
      { item: 'Slot Port Klang – Singapore (40ft)', unit: 'FEU', rate: 230, currency: 'USD' },
      { item: 'Reefer surcharge', unit: 'unit', rate: 90, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 5000, discountPct: 0 },
      { fromQty: 5000, toQty: 8000, discountPct: 4 },
      { fromQty: 8000, toQty: null, discountPct: 6 },
    ],
    amendments: [
      { id: 'AM-1071', date: '2026-09-01', summary: 'Reefer surcharge raised from USD 75 to USD 90', docType: 'email', docRef: 'Email – Reefer surcharge revision', title: 'Email – Reefer surcharge revision', subject: 'Reefer surcharge revision', body: ['Agreed: reefer surcharge USD 90 per unit effective 1 Sep 2026.'] },
    ],
    tempRateApprovals: [],
  },
  {
    id: 'CTR-108', supplierId: 'SUP-08', serviceType: 'Port agency', currency: 'USD',
    validFrom: '2025-01-01', validTo: '2026-12-31', status: 'expiring', source: 'Email', volumeYtd: 72,
    rateCard: [
      { item: 'Agency fee per call', unit: 'call', rate: 1250, currency: 'USD' },
      { item: 'Customs documentation', unit: 'call', rate: 210, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 80, discountPct: 0 },
      { fromQty: 80, toQty: null, discountPct: 4 },
    ],
    amendments: [],
    tempRateApprovals: [],
  },
  {
    id: 'CTR-109', supplierId: 'SUP-01', serviceType: 'Reefer monitoring', currency: 'USD',
    validFrom: '2025-01-01', validTo: '2026-06-30', status: 'expired', source: 'SharePoint', volumeYtd: 0,
    rateCard: [{ item: 'Reefer monitoring', unit: 'day', rate: 12, currency: 'USD' }],
    discountTiers: [{ fromQty: 0, toQty: null, discountPct: 0 }],
    amendments: [],
    tempRateApprovals: [],
  },
  {
    id: 'CTR-110', supplierId: 'SUP-06', serviceType: 'Depot storage & M&R', currency: 'USD',
    validFrom: '2027-07-01', validTo: '2029-06-30', status: 'draft', source: 'Icertis', volumeYtd: 0,
    rateCard: [{ item: 'Storage (per TEU per day)', unit: 'TEU-day', rate: 2.6, currency: 'USD' }],
    discountTiers: [{ fromQty: 0, toQty: null, discountPct: 0 }],
    amendments: [],
    tempRateApprovals: [],
  },
];
