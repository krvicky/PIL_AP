/**
 * Seven scripted "hero" invoices (H1–H7). Their numbers are shown next to real invoice
 * invoice images, so every amount here is exact. All amounts are USD.
 * Names come from names.ts so they can be swapped in one place.
 */
import type { AgentVerdict, Case, Contract, PurchaseOrder, Supplier } from '../types';
import type { InvoiceSpec } from './invoices';
import { BUYER, PEOPLE, SUPPLIER_NAMES, VESSELS } from './names';

const SIGN_OFF = ['Kind regards,', `Accounts Payable, ${BUYER.name}`];

// ---------------------------------------------------------------- Suppliers

export const heroSuppliers: Supplier[] = [
  { id: 'SUP-H1', name: SUPPLIER_NAMES['SUP-H1'], type: 'terminal', country: 'Singapore', port: 'Singapore', taxId: 'SG-GST-200811234D', bankAccount: 'DBS ••••9481', history12m: { count: 64, avgAmount: 98000 }, emailDomain: 'straitsterminal.example', phone: '+65 6200 1001', address: '7 Keppel Terminal Avenue, Singapore' },
  { id: 'SUP-H2', name: SUPPLIER_NAMES['SUP-H2'], type: 'port-agent', country: 'Malaysia', port: 'Port Klang', taxId: 'MY-SST-B16-1711-32004410', bankAccount: 'Maybank ••••9482', history12m: { count: 22, avgAmount: 7800 }, emailDomain: 'klangmaritime.example', phone: '+60 3 3200 1002', address: 'Jalan Pelabuhan Utara, Port Klang, Selangor' },
  { id: 'SUP-H3', name: SUPPLIER_NAMES['SUP-H3'], type: 'haulier', country: 'UAE', port: 'Jebel Ali', taxId: 'AE-TRN-100398765400003', bankAccount: 'Emirates NBD ••••9483', history12m: { count: 41, avgAmount: 31000 }, emailDomain: 'gulfinlandhaulage.example', phone: '+971 4 880 1003', address: 'Jebel Ali Industrial Area 1, Dubai' },
  { id: 'SUP-H4', name: SUPPLIER_NAMES['SUP-H4'], type: 'feeder', country: 'Bangladesh', port: 'Singapore', taxId: 'BD-BIN-000123456-0101', bankAccount: 'Sonali Bank ••••9484', history12m: { count: 24, avgAmount: 52000 }, emailDomain: 'bobfeeders.example', phone: '+880 31 250 1004', address: 'Agrabad Commercial Area, Chittagong' },
  { id: 'SUP-H5', name: SUPPLIER_NAMES['SUP-H5'], type: 'depot', country: 'Kenya', port: 'Mombasa', taxId: 'KE-PIN-P052345678S', bankAccount: 'KCB ••••9485', history12m: { count: 36, avgAmount: 29500 }, emailDomain: 'eacdepot.example', phone: '+254 41 220 1005', address: 'Port Reitz Road, Mombasa' },
  { id: 'SUP-H6', name: SUPPLIER_NAMES['SUP-H6'], type: 'port-agent', country: 'China', port: 'Qingdao', taxId: 'CN-USCC-91370211MA3D5678Y', bankAccount: 'Bank of China ••••9486', history12m: { count: 11, avgAmount: 9200 }, emailDomain: 'shandongoceanagency.example', phone: '+86 532 8000 6006', address: 'Xinjiang Road, Shibei District, Qingdao' },
  { id: 'SUP-H7', name: SUPPLIER_NAMES['SUP-H7'], type: 'bunker', country: 'Singapore', port: 'Singapore', taxId: 'SG-GST-201502345H', bankAccount: 'DBS ••••9487', history12m: { count: 18, avgAmount: 610000 }, emailDomain: 'lioncitymarinefuels.example', phone: '+65 6200 1007', address: '12 Pulau Bukom Road, Singapore' },
];

// ---------------------------------------------------------------- Contracts

export const heroContracts: Contract[] = [
  {
    id: 'CT-STS-2025-01', supplierId: 'SUP-H1', serviceType: 'Terminal handling', currency: 'USD',
    validFrom: '2025-01-01', validTo: '2027-12-31', status: 'active', source: 'SAP Ariba', volumeYtd: 38500, volumeUnit: 'moves',
    rateCard: [
      { item: "20' container handling", unit: 'move', rate: 92, currency: 'USD' },
      { item: "40' container handling", unit: 'move', rate: 138, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 50000, discountPct: 0 },
      { fromQty: 50000, toQty: null, discountPct: 2 },
    ],
    amendments: [], tempRateApprovals: [],
  },
  {
    id: 'CT-KMA-2026-03', supplierId: 'SUP-H2', serviceType: 'Port agency', currency: 'USD',
    validFrom: '2026-02-01', validTo: '2027-01-31', status: 'active', source: 'Email', volumeYtd: 17, volumeUnit: 'calls',
    rateCard: [
      { item: 'Agency fee', unit: 'call', rate: 2400, currency: 'USD' },
      { item: 'Pilotage', unit: 'movement', rate: 1150, currency: 'USD' },
      { item: 'Towage', unit: 'tug job', rate: 1900, currency: 'USD' },
    ],
    discountTiers: [{ fromQty: 0, toQty: null, discountPct: 0 }],
    amendments: [], tempRateApprovals: [],
  },
  {
    id: 'CT-GIH-2026-02', supplierId: 'SUP-H3', serviceType: 'Inland haulage', currency: 'USD',
    validFrom: '2026-01-01', validTo: '2027-12-31', status: 'active', source: 'SharePoint', volumeYtd: 1050, volumeUnit: 'TEU',
    rateCard: [{ item: 'Container haulage', unit: 'TEU', rate: 285, currency: 'USD' }],
    discountTiers: [
      { fromQty: 0, toQty: 3000, discountPct: 0 },
      { fromQty: 3000, toQty: null, discountPct: 2 },
    ],
    amendments: [],
    tempRateApprovals: [
      {
        id: 'TRA-GIH-01', item: 'Container haulage', rate: 310, validFrom: '2026-11-01', validTo: '2026-12-31',
        reason: 'Fuel surcharge', approvedBy: PEOPLE.headOfProcurement,
        docType: 'email', docRef: 'Email – Temporary haulage rate approval (fuel surcharge)',
        title: 'Temporary haulage rate approval',
        subject: 'APPROVED: temporary rate USD 310.00 per TEU, 1 Nov – 31 Dec 2026',
        from: BUYER.procurementEmail, to: 'ops@gulfinlandhaulage.example', sentOn: '2026-10-28',
        body: [
          'Dear Gulf Inland Haulage team,',
          'Following the rise in diesel prices, we approve a temporary rate of USD 310.00 per TEU for container haulage from Jebel Ali (contract rate USD 285.00 per TEU).',
          'Validity: 1 November 2026 to 31 December 2026. The contract rate applies again from 1 January 2027.',
          'Reason: fuel surcharge.',
          `Approved by: ${PEOPLE.headOfProcurement}`,
        ],
      },
    ],
  },
  {
    id: 'CT-BBF-2025-04', supplierId: 'SUP-H4', serviceType: 'Feeder slot charter', currency: 'USD',
    validFrom: '2025-10-01', validTo: '2027-09-30', status: 'active', source: 'Oracle', volumeYtd: 10240, volumeUnit: 'TEU',
    rateCard: [
      { item: 'Feeder slots', unit: 'TEU', rate: 195, currency: 'USD' },
      { item: 'Reefer surcharge', unit: 'unit', rate: 85, currency: 'USD' },
    ],
    discountTiers: [
      { fromQty: 0, toQty: 10000, discountPct: 0 },
      { fromQty: 10000, toQty: null, discountPct: 3 },
    ],
    amendments: [
      {
        id: 'AM-BBF-02', date: '2026-10-01', summary: 'Singapore – Chittagong slot rate lowered from USD 195.00 to USD 180.00 per TEU',
        docType: 'addendum', docRef: 'Addendum 2 – CT-BBF-2025-04.pdf', title: 'Addendum No. 2', sentOn: '2026-09-24',
        body: [
          `This Addendum No. 2 amends Contract CT-BBF-2025-04 between ${BUYER.name} and ${SUPPLIER_NAMES['SUP-H4']}.`,
          '1. With effect from 1 October 2026, the slot rate for Singapore – Chittagong is reduced from USD 195.00 to USD 180.00 per TEU.',
          '2. All other terms, including the annual volume-discount tiers in Schedule B (3% from 10,000 TEU), remain unchanged.',
        ],
      },
      {
        id: 'AM-BBF-01', date: '2026-04-01', summary: 'Reefer surcharge set at USD 85.00 per unit',
        docType: 'addendum', docRef: 'Addendum 1 – CT-BBF-2025-04.pdf', title: 'Addendum No. 1', sentOn: '2026-03-20',
        body: [
          `This Addendum No. 1 amends Contract CT-BBF-2025-04 between ${BUYER.name} and ${SUPPLIER_NAMES['SUP-H4']}.`,
          '1. With effect from 1 April 2026, the reefer surcharge is USD 85.00 per unit.',
        ],
      },
    ],
    tempRateApprovals: [],
  },
  {
    id: 'CT-EAC-2026-01', supplierId: 'SUP-H5', serviceType: 'Depot repair & cleaning', currency: 'USD',
    validFrom: '2026-01-01', validTo: '2026-12-31', status: 'expiring', source: 'Icertis', volumeYtd: 2050, volumeUnit: 'jobs',
    rateCard: [
      { item: 'Container repairs', unit: 'unit', rate: 290, currency: 'USD' },
      { item: 'Container cleaning', unit: 'unit', rate: 34, currency: 'USD' },
    ],
    discountTiers: [{ fromQty: 0, toQty: null, discountPct: 0 }],
    amendments: [], tempRateApprovals: [],
  },
  {
    id: 'CT-SOA-2026-05', supplierId: 'SUP-H6', serviceType: 'Port agency', currency: 'USD',
    validFrom: '2026-01-01', validTo: '2027-06-30', status: 'active', source: 'Email', volumeYtd: 6, volumeUnit: 'calls',
    rateCard: [
      { item: 'Port agency and husbandry services', unit: 'lump sum (as quoted per call)', rate: 9200, currency: 'USD' },
    ],
    discountTiers: [{ fromQty: 0, toQty: null, discountPct: 0 }],
    amendments: [], tempRateApprovals: [],
  },
  {
    id: 'CT-LCM-2026-02', supplierId: 'SUP-H7', serviceType: 'Bunker supply', currency: 'USD',
    validFrom: '2026-07-01', validTo: '2027-06-30', status: 'active', source: 'SAP Ariba', volumeYtd: 1600, volumeUnit: 'MT',
    rateCard: [{ item: 'VLSFO bunker fuel', unit: 'MT', rate: 612, currency: 'USD' }],
    discountTiers: [{ fromQty: 0, toQty: null, discountPct: 0 }],
    amendments: [], tempRateApprovals: [],
  },
];

// ---------------------------------------------------------------- Purchase orders

export const heroPurchaseOrders: PurchaseOrder[] = [
  { id: '4500012871', supplierId: 'SUP-H1', contractId: 'CT-STS-2025-01', description: 'Terminal handling – Singapore H2 2026', currency: 'USD', value: 1_500_000, quantity: 15000, unit: 'move', consumedValue: 640_000, consumedQty: 6900, createdAt: '2026-07-01' },
  { id: '4500013102', supplierId: 'SUP-H2', contractId: 'CT-KMA-2026-03', description: 'Port agency – Port Klang', currency: 'USD', value: 120_000, quantity: 40, unit: 'call', consumedValue: 52_000, consumedQty: 17, createdAt: '2026-06-01' },
  { id: '4500012655', supplierId: 'SUP-H3', contractId: 'CT-GIH-2026-02', description: 'Container haulage – Jebel Ali', currency: 'USD', value: 600_000, quantity: 2000, unit: 'TEU', consumedValue: 312_000, consumedQty: 1050, createdAt: '2026-04-01' },
  { id: '4500012990', supplierId: 'SUP-H4', contractId: 'CT-BBF-2025-04', description: 'Feeder slots Singapore – Chittagong 2026', currency: 'USD', value: 2_400_000, quantity: 12000, unit: 'TEU', consumedValue: 1_860_000, consumedQty: 9940, createdAt: '2026-01-05' },
  { id: '4500011540', supplierId: 'SUP-H5', contractId: 'CT-EAC-2026-01', description: 'Annual blanket PO – depot repairs & cleaning, Mombasa', currency: 'USD', value: 500_000, quantity: 2400, unit: 'job', consumedValue: 478_200, consumedQty: 2050, createdAt: '2026-01-01', blanket: true },
  { id: '4500013340', supplierId: 'SUP-H6', contractId: 'CT-SOA-2026-05', description: 'Port agency – Qingdao', currency: 'USD', value: 150_000, quantity: 16, unit: 'call', consumedValue: 55_200, consumedQty: 6, createdAt: '2026-05-01' },
  { id: '4500013417', supplierId: 'SUP-H7', contractId: 'CT-LCM-2026-02', description: 'Bunker VLSFO – Singapore Q4 2026', currency: 'USD', value: 3_000_000, quantity: 4900, unit: 'MT', consumedValue: 980_000, consumedQty: 1600, createdAt: '2026-10-01' },
];

// ---------------------------------------------------------------- Invoices

export const heroSpecs: InvoiceSpec[] = [
  // H1 — Happy path: all four stages pass, cleared by agents with no human touch.
  {
    hero: 1, no: 'STS-2611-0482', sup: 'SUP-H1', po: '4500012871', src: 'EDI', status: 'payables_queue',
    vessel: VESSELS.pacificMeridian, voyage: '0142W', port: 'Singapore', recv: '2026-11-19T08:30:00', invoiceDate: '2026-11-18',
    lines: [["20' container handling", 420, 'move', 92], ["40' container handling", 510, 'move', 138]],
    grnId: 'TDR-SIN-0142W',
  },

  // H2 — Missing field: voyage number blank, later stages not run until resolved.
  {
    hero: 2, no: 'KMA-11-2290', sup: 'SUP-H2', po: '4500013102', src: 'Email', status: 'needs_action',
    vessel: VESSELS.pacificHarmony, voyage: '', port: 'Port Klang', recv: '2026-11-21T09:20:00', invoiceDate: '2026-11-20',
    lines: [['Agency fee', 1, 'call', 2400], ['Pilotage', 2, 'movement', 1150], ['Towage', 2, 'tug job', 1900]],
    grnId: 'SOF-PKG-0098E', grnVoyage: '0098E',
    suggest: {
      action: 'send_back',
      rationale: 'The voyage number is blank, so the agents cannot match this invoice to a port call. Send it back, or enter the voyage number from the Statement of Facts and override.',
      draft: {
        kind: 'email', to: 'accounts@klangmaritime.example', subject: 'Invoice KMA-11-2290: voyage number missing',
        body: [
          'Dear Klang Maritime Agencies team,',
          `We received invoice KMA-11-2290 (USD 8,500.00) for ${VESSELS.pacificHarmony} at Port Klang. The voyage number is blank, so we cannot match it to the port call.`,
          'Please reissue the invoice with the voyage number, or reply with it so we can complete our checks.',
          ...SIGN_OFF,
        ],
      },
    },
  },

  // H3 — Rate above contract, fully covered by a time-bound approval email.
  {
    hero: 3, no: 'GIH-26-7715', sup: 'SUP-H3', po: '4500012655', src: 'SharePoint', status: 'needs_action',
    vessel: VESSELS.pacificCrest, voyage: '0211W', port: 'Jebel Ali', recv: '2026-11-25T10:00:00', invoiceDate: '2026-11-24', serviceDate: '2026-11-20',
    lines: [['Container haulage', 120, 'TEU', 310]],
    grnId: 'POD-JEA-0211W',
    checks: {
      'k-rates': ['pass', 'Billed at the approved time-bound rate of USD 310.00 per TEU (contract rate USD 285.00).'],
      'k-approvals': ['review',
        'Billed USD 310.00 per TEU; the contract rate is USD 285.00 (expected USD 34,200.00, variance USD 3,000.00). The variance is fully covered by the time-bound approval of USD 310.00 per TEU from 1 Nov to 31 Dec 2026 (fuel surcharge), approved by the Head of Procurement.',
        [{ kind: 'approval_email', id: 'TRA-GIH-01', label: 'Approval email' }]],
    },
    suggest: {
      action: 'approve',
      rationale: 'The USD 3,000.00 variance is fully covered by a valid, approved time-bound rate. Approve to the Payables queue.',
    },
  },

  // H4 — Addendum lowered the rate and a volume-discount tier was crossed. Overbilled 6,120.00.
  {
    hero: 4, no: 'BBF-2026-1184', sup: 'SUP-H4', po: '4500012990', src: 'EDI', status: 'needs_action',
    vessel: VESSELS.bengalTrader, voyage: '0456N', port: 'Singapore', route: 'Singapore to Chittagong', recv: '2026-11-27T03:15:00', invoiceDate: '2026-11-26',
    // Feeder invoices print feeder voyage and route, not vessel or port.
    sources: { vessel: 'feeder schedule for voyage 0456N', port: 'route on the invoice (Singapore to Chittagong)' },
    lines: [['Feeder slots', 300, 'TEU', 195]],
    grnId: 'FLR-SIN-0456N', overbilled: 6120,
    checks: {
      'k-addenda': ['fail',
        'Billed USD 195.00 per TEU. Addendum 2, effective 1 Oct 2026, lowered this route to USD 180.00 per TEU. Correct base: 300 × 180.00 = USD 54,000.00.',
        [{ kind: 'addendum', id: 'AM-BBF-02', label: 'Addendum 2' }]],
      'k-discount': ['fail',
        'The supplier crossed the 10,000 TEU annual tier, so a 3% discount applies: USD 54,000.00 − 1,620.00 = USD 52,380.00. Overbilled: USD 6,120.00.',
        [{ kind: 'contract', id: 'CT-BBF-2025-04', label: 'Contract discount tiers' }]],
    },
    suggest: {
      action: 'send_back',
      rationale: 'Request a credit note for USD 6,120.00: the Addendum 2 rate plus the 3% volume discount.',
      draft: {
        kind: 'credit_note', to: 'accounts@bobfeeders.example', subject: 'Credit note request: invoice BBF-2026-1184 (USD 6,120.00)',
        body: [
          'Dear Bay of Bengal Feeders team,',
          'Invoice BBF-2026-1184 bills 300 TEU on Singapore – Chittagong, voyage 0456N, at USD 195.00 per TEU (USD 58,500.00).',
          'Under Addendum 2 (effective 1 Oct 2026) the rate for this route is USD 180.00 per TEU, which gives USD 54,000.00.',
          'Our 2026 volume has passed the 10,000 TEU tier, so the 3% discount applies. The amount due is USD 52,380.00.',
          'Please issue a credit note for USD 6,120.00.',
          ...SIGN_OFF,
        ],
      },
    },
  },

  // H5 — Blanket PO limit exceeded. Vessel and voyage not required for depot services.
  {
    hero: 5, no: 'EAC-MR-3391', sup: 'SUP-H5', po: '4500011540', src: 'Email', status: 'escalated',
    vessel: '', voyage: '', port: 'Mombasa', recv: '2026-11-28T11:40:00', invoiceDate: '2026-11-27',
    lines: [['Container repairs', 86, 'unit', 290], ['Container cleaning', 190, 'unit', 34]],
    grnId: 'DRC-MBA-2611',
    checks: {
      'm-balance': ['fail',
        'Annual blanket PO 4500011540 (USD 500,000.00) has USD 478,200.00 consumed. This invoice takes it to USD 509,600.00, which is USD 9,600.00 over the limit.'],
    },
    suggest: {
      action: 'escalate',
      rationale: 'Work is confirmed and rates match the contract, but the blanket PO is exhausted. Escalate to the manager for a PO uplift.',
    },
  },

  // H6 — Unusual pattern: amount spike, unknown sender domain, off-cycle arrival.
  {
    hero: 6, no: 'SOA-QD-0917', sup: 'SUP-H6', po: '4500013340', src: 'Email', status: 'escalated',
    vessel: VESSELS.pacificHorizon, voyage: '0175E', port: 'Qingdao', recv: '2026-12-09T14:05:00', invoiceDate: '2026-12-09',
    sender: 'billing@shandong-oceanagency.example',
    lines: [['Port agency and husbandry services', 1, 'lump sum', 46800]],
    grnId: 'SOF-TAO-0175E',
    checks: {
      'p-amount': ['fail', 'USD 46,800.00 is about 5× this supplier’s 12-month average of USD 9,200.00.', undefined, { multiple: 46800 / 9200 }],
      'p-sender': ['fail', 'Sent from shandong-oceanagency.example. The domain on record is shandongoceanagency.example.'],
      'p-timing': ['review', 'This supplier normally invoices in the last week of the month. This invoice arrived on the 9th.', undefined, { days: 15 }],
    },
    suggest: {
      action: 'escalate',
      rationale: 'Three unusual signals together. Escalate, and verify the invoice by phone using the number on record (+86 532 8000 6006), not any number on the invoice.',
    },
  },

  // H7 — Bunker quantity: BDN shows less than billed. Overbilled 22,032.00.
  {
    hero: 7, no: 'LCM-BK-5528', sup: 'SUP-H7', po: '4500013417', src: 'EDI', status: 'needs_action',
    vessel: VESSELS.pacificSummit, voyage: '0087E', port: 'Singapore', recv: '2026-12-01T16:45:00', invoiceDate: '2026-11-30',
    lines: [['VLSFO bunker fuel', 1250, 'MT', 612]],
    grnQtys: [1214], grnId: 'BDN-SIN-0087E', overbilled: 22032,
    checks: {
      'm-qty': ['fail',
        'Billed 1,250.000 MT. The Bunker Delivery Note shows 1,214.000 MT delivered (USD 742,968.00). Variance: 36.000 MT, USD 22,032.00.',
        [{ kind: 'grn', id: 'BDN-SIN-0087E', label: 'Bunker Delivery Note' }], { pct: (36 / 1214) * 100 }],
    },
    suggest: {
      action: 'send_back',
      rationale: 'Dispute the 36.000 MT with the supplier and pay the BDN quantity only (USD 742,968.00).',
      draft: {
        kind: 'quantity_dispute', to: 'accounts@lioncitymarinefuels.example', subject: 'Quantity dispute: invoice LCM-BK-5528 (36.000 MT)',
        body: [
          'Dear Lion City Marine Fuels team,',
          `Invoice LCM-BK-5528 bills 1,250.000 MT VLSFO for ${VESSELS.pacificSummit} (voyage 0087E) at USD 612.00 per MT, a total of USD 765,000.00.`,
          'The signed Bunker Delivery Note BDN-SIN-0087E shows 1,214.000 MT delivered (USD 742,968.00).',
          'We will pay for the BDN quantity, USD 742,968.00, and dispute the remaining 36.000 MT (USD 22,032.00). Please issue a credit note or send evidence of the additional delivery.',
          ...SIGN_OFF,
        ],
      },
    },
  },
];

// ---------------------------------------------------------------- Manager cases (H5, H6)

export const heroCases: Case[] = [
  {
    id: 'CASE-501', invoiceId: 'inv-eac-mr-3391', category: 'PO limit exceeded',
    headline: 'Blanket PO 4500011540 would be USD 9,600.00 over its USD 500,000.00 limit',
    escalatedBy: 'Matching agent', escalatedAt: '2026-11-28T11:55:00', priority: 'normal', thread: [],
    narrative: [
      `${SUPPLIER_NAMES['SUP-H5']} billed USD 31,400.00 for 86 container repairs and 190 cleanings at Mombasa.`,
      'The Depot Repair Completion report confirms all the work, and the rates match contract CT-EAC-2026-01.',
      'The annual blanket PO 4500011540 (USD 500,000.00) already has USD 478,200.00 consumed. This invoice would take it to USD 509,600.00, USD 9,600.00 over the limit.',
      'The depot bills about USD 42,000 a month, so December will need more headroom as well.',
    ],
    similarCases: [
      {
        id: 'SC-H5-1', scope: 'same', supplierName: SUPPLIER_NAMES['SUP-H5'], invoiceNo: 'EAC-MR-2817',
        summary: 'Blanket PO 4500009870 exceeded by USD 12,450.00 in November 2025.',
        resolution: `PO uplift of USD 60,000.00 approved by the Head of Department; invoice paid in full.`,
        resolvedOn: '2025-11-28',
      },
      {
        id: 'SC-H5-2', scope: 'other', supplierName: SUPPLIER_NAMES['SUP-06'], invoiceNo: 'YSD-26-1490',
        summary: 'Depot invoice exceeded the remaining PO balance by USD 4,300.00.',
        resolution: 'Part-paid up to the PO limit; the balance was paid after a new PO was raised.',
        resolvedOn: '2026-08-19',
      },
    ],
    recommendation: {
      action: 'approve',
      rationale: 'Approve and raise a PO uplift of at least USD 9,600.00 (USD 60,000.00 would also cover December, as last year). Needs Head of Department sign-off.',
    },
  },
  {
    id: 'CASE-502', invoiceId: 'inv-soa-qd-0917', category: 'Unusual pattern',
    headline: 'About 5× the usual amount, from an unrecognised sender domain, off-cycle',
    escalatedBy: 'Pattern agent', escalatedAt: '2026-12-09T14:20:00', priority: 'normal', thread: [],
    narrative: [
      `${SUPPLIER_NAMES['SUP-H6']} invoiced USD 46,800.00 as a lump sum for port agency and husbandry for ${VESSELS.pacificHorizon} (0175E) at Qingdao.`,
      'That is about 5× the supplier’s 12-month average of USD 9,200.00.',
      'It came from shandong-oceanagency.example. The domain on record is shandongoceanagency.example.',
      'The supplier normally invoices in the last week of the month. This arrived on the 9th.',
      'Completeness, contract and 3-way checks passed, so the invoice looks valid on paper.',
    ],
    similarCases: [
      {
        id: 'SC-H6-1', scope: 'other', supplierName: SUPPLIER_NAMES['SUP-08'], invoiceNo: 'KPS-26-0127',
        summary: 'Large off-cycle invoice from a look-alike email domain.',
        resolution: 'A callback to the number on record found a spoofed sender. The supplier’s bank details were frozen pending confirmation.',
        resolvedOn: '2026-03-12',
      },
    ],
    recommendation: {
      action: 'request_info',
      rationale: 'Hold payment. Call the supplier on the number on record (+86 532 8000 6006) to confirm the invoice and the sender before any approval.',
    },
  },
];

// ---------------------------------------------------------------- Agent verdicts (banner + queue column)

const HERO_VERDICTS: Record<number, AgentVerdict> = {
  1: {
    headline: 'Clean match: cleared to the Payables queue with no human touch',
    short: 'All checks passed',
    narration: [
      'Rates match contract CT-STS-2025-01, and the Terminal Departure Report confirms all 930 moves.',
      'PO 4500012871 has enough balance, and nothing unusual was found.',
    ],
  },
  2: {
    headline: 'Voyage number missing: other checks paused',
    short: 'Voyage number missing',
    narration: [
      `The invoice has no voyage number, so it cannot be matched to a port call for ${VESSELS.pacificHarmony}.`,
      'The Statement of Facts for this call shows voyage 0098E. Send it back, or enter 0098E and override.',
    ],
    evidence: { kind: 'grn', id: 'SOF-PKG-0098E', label: 'Statement of Facts' },
  },
  3: {
    headline: 'Rate is 25.00 above contract, but covered by an approved temporary rate until 31 Dec 2026',
    short: 'Rate +25.00/TEU, covered by approval',
    narration: [
      '120 TEU billed at USD 310.00 against a contract rate of USD 285.00: a variance of USD 3,000.00.',
      'The Head of Procurement approved USD 310.00 per TEU from 1 Nov to 31 Dec 2026 as a fuel surcharge.',
    ],
    evidence: { kind: 'approval_email', id: 'TRA-GIH-01', label: 'Approval email' },
  },
  4: {
    headline: 'Overbilled by USD 6,120.00: old rate and missing volume discount',
    short: 'Overbilled 6,120.00',
    narration: [
      'Addendum 2 cut this route to USD 180.00 per TEU from 1 Oct 2026, and the 10,000 TEU tier earns 3% off.',
      'Amount due is USD 52,380.00, not USD 58,500.00. A credit note request is drafted.',
    ],
    evidence: { kind: 'addendum', id: 'AM-BBF-02', label: 'Addendum 2' },
  },
  5: {
    headline: 'Blanket PO would go USD 9,600.00 over its limit',
    short: 'PO limit exceeded by 9,600.00',
    narration: [
      'Work and rates check out, but PO 4500011540 has USD 21,800.00 left and this invoice is USD 31,400.00.',
      'Escalated to the manager for a PO uplift.',
    ],
    evidence: { kind: 'po', id: '4500011540', label: 'Purchase order' },
  },
  6: {
    headline: 'Three unusual signals: verify by phone before paying',
    short: 'Amount spike, new sender, off-cycle',
    narration: [
      'About 5× the usual amount, sent from an unrecognised email domain, and off the supplier’s billing cycle.',
      'Escalated to the manager. Call back on the number on record, not the one on the invoice.',
    ],
  },
  7: {
    headline: 'Billed 36.000 MT more than delivered (USD 22,032.00)',
    short: '36.000 MT over BDN',
    narration: [
      'The Bunker Delivery Note shows 1,214.000 MT delivered against 1,250.000 MT billed.',
      'Pay the delivered quantity only (USD 742,968.00). A quantity dispute is drafted.',
    ],
    evidence: { kind: 'grn', id: 'BDN-SIN-0087E', label: 'Bunker Delivery Note' },
  },
};
for (const s of heroSpecs) if (s.hero) s.verdict = HERO_VERDICTS[s.hero];
