import type {
  AgentVerdict, GoodsReceipt, InvoiceHold, Invoice, InvoiceLine, InvoiceSourceType, InvoiceStatus, Port, PurchaseOrder, SuggestedAction, Supplier,
} from '../types';
import {
  assembleChecks, buildLaterChecks, CHECK_STAGES, completenessStage, outcomesKey, toFindings, RECEIPT_DOC_TYPE, stageOutcome, type CheckOverrides,
} from './checks';
import type { CheckRules } from './checkRules';
import { addDays, addMinutes } from './clock';
import { VESSELS } from './names';

type LineSpec = [description: string, qty: number, unit: string, unitPrice: number];

/** Compact invoice definition used by both background and hero seeds. */
export interface InvoiceSpec {
  no: string;
  sup: string;
  po: string;
  /** Contract reference on the invoice; defaults to the PO's contract. '' = missing. */
  contract?: string;
  src: InvoiceSourceType;
  status: InvoiceStatus;
  vessel: string;
  voyage: string;
  port: Port;
  route?: string;
  recv: string; // ISO datetime
  invoiceDate?: string;
  serviceDate?: string;
  /** Supplier tax ID on the invoice; defaults to the supplier master. '' = missing. */
  taxId?: string;
  sender?: string;
  lines: LineSpec[];
  /** Confirmed quantity per line; defaults to billed quantity. null = no receipt document. */
  grnQtys?: number[] | null;
  grnId?: string;
  grnDate?: string;
  /** Voyage shown on the receipt document, if it differs from the invoice. */
  grnVoyage?: string;
  checks?: CheckOverrides;
  suggest?: SuggestedAction;
  hero?: number;
  overbilled?: number;
  /** Header fields not printed on the invoice image, and where the agents took them from. */
  sources?: Invoice['fieldSources'];
  verdict?: AgentVerdict;
  // Generated history: how the invoice was resolved.
  historical?: boolean;
  clearedBy?: Invoice['clearedBy'];
  clearedByName?: string;
  clearedAt?: string;
  closedAt?: string;
  paidOn?: string;
  comment?: { by: string; text: string; at: string };
  /** Who placed the invoice in its seeded queue; defaults to agents, or the person who placed a hold. */
  placedBy?: Invoice['placedBy'];
  /** Seeded hold (status must be 'on_hold'). */
  hold?: InvoiceHold;
  /** History: a completeness failure that an analyst overrode with this comment; later stages then ran. */
  overridden?: string;
}

export interface BuildContext {
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  /** Check rules in force; defaults to DEFAULT_RULES. */
  rules?: CheckRules;
}

const PASS_SUGGEST: SuggestedAction = {
  action: 'approve',
  rationale: 'All four checks passed. Safe to release to the Payables queue.',
};

export const round2 = (n: number) => Math.round(n * 100) / 100;
const daysBefore = (iso: string, days: number) => {
  const d = new Date(iso.slice(0, 10) + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

function toLines(lines: LineSpec[]): InvoiceLine[] {
  return lines.map(([description, qty, unit, unitPrice]) => ({
    description, qty, unit, unitPrice, amount: round2(qty * unitPrice),
  }));
}

export function buildInvoice(s: InvoiceSpec, ctx: BuildContext, seq: number): { invoice: Invoice; grn?: GoodsReceipt } {
  const supplier = ctx.suppliers.find((x) => x.id === s.sup);
  if (!supplier) throw new Error(`Unknown supplier ${s.sup} on ${s.no}`);
  const po = ctx.purchaseOrders.find((p) => p.id === s.po);
  const lines = toLines(s.lines);
  const invoiceDate = s.invoiceDate ?? s.recv.slice(0, 10);
  const serviceDate = s.serviceDate ?? daysBefore(invoiceDate, 2);

  let grn: GoodsReceipt | undefined;
  if (s.grnQtys !== null) {
    const qtys = s.grnQtys ?? lines.map((l) => l.qty);
    grn = {
      id: s.grnId ?? `GRN-${70100 + seq}`,
      poId: s.po,
      docType: RECEIPT_DOC_TYPE[supplier.type],
      date: s.grnDate ?? serviceDate,
      lines: lines.map((l, i) => ({ description: l.description, qty: qtys[i] ?? 0, unit: l.unit })),
      port: s.port,
      vessel: s.vessel,
      voyage: s.grnVoyage ?? (s.voyage || undefined),
    };
  }

  // Hero invoice images print no tax ID, service date, bank details or confirmation reference:
  // the agents take them from the supplier master and the linked receipt document.
  const fieldSources: Invoice['fieldSources'] = s.hero
    ? {
      supplierTaxId: 'supplier master',
      bankDetails: 'supplier master',
      ...(grn ? { serviceDate: `${grn.docType} ${grn.id}`, serviceConfirmationRef: `linked ${grn.docType}` } : {}),
      ...s.sources,
    }
    : s.sources;
  const header = {
    poId: s.po,
    contractId: s.contract ?? po?.contractId ?? '',
    vessel: s.vessel,
    voyage: s.voyage,
    port: s.port,
    serviceDate,
    supplierTaxId: s.taxId ?? supplier.taxId,
    currency: po?.currency ?? 'USD',
    bankDetails: supplier.bankAccount,
    serviceConfirmationRef: grn?.id ?? '',
    fieldSources,
  };
  let { checks, deferred } = assembleChecks(completenessStage(header, supplier.type, ctx.rules, s.checks), buildLaterChecks(s.checks));
  if (s.overridden && deferred) {
    checks = {
      completeness: checks.completeness.map((c) => (c.result === 'fail' ? { ...c, result: 'review' as const, reason: `Overridden by analyst: ${s.overridden}` } : c)),
      ...deferred,
    };
    deferred = undefined;
  }
  const allPass = CHECK_STAGES.every((st) => stageOutcome(checks[st]) === 'pass');

  const invoice: Invoice = {
    id: `inv-${s.no.toLowerCase()}`,
    invoiceNo: s.no,
    supplierId: s.sup,
    ...header,
    grnIds: grn ? [grn.id] : [],
    source: s.src,
    status: s.status,
    route: s.route,
    receivedAt: s.recv,
    invoiceDate,
    senderEmail: s.sender ?? (s.src === 'Email' ? `billing@${supplier.emailDomain}` : undefined),
    amount: round2(lines.reduce((a, l) => a + l.amount, 0)),
    lines,
    imagePath: `/samples/invoices/${s.no}.png`,
    checks,
    deferredChecks: deferred,
    suggestedAction: s.suggest ?? PASS_SUGGEST,
    baseSuggestion: s.suggest ?? PASS_SUGGEST,
    findings: toFindings(s.checks),
    placedBy: s.placedBy ?? (s.hold ? 'person' : 'agents'),
    hero: s.hero,
    hold: s.hold,
    comments: s.hold ? [{ at: s.hold.since, by: s.hold.by, text: s.hold.comment }] : s.comment ? [s.comment] : [],
    clearedBy: s.clearedBy ?? (s.status === 'payables_queue' && allPass ? 'agents' : undefined),
    clearedByName: s.clearedByName ?? (s.clearedBy ? undefined : s.status === 'payables_queue' && allPass ? 'Agents' : undefined),
    // Agents clear a clean invoice a few minutes after it arrives.
    clearedAt: s.clearedAt ?? (s.status === 'payables_queue' && allPass ? addMinutes(s.recv, 4 + (seq % 9)) : undefined),
    closedAt: s.closedAt,
    dueDate: addDays(invoiceDate, 30),
    paidOn: s.paidOn,
    // Hero text applies only while the stage outcomes are what it was written for.
    verdict: s.verdict ? { ...s.verdict, forOutcomes: outcomesKey(checks) } : undefined,
    historical: s.historical,
    overbilledAmount: s.overbilled,
  };
  return { invoice, grn };
}

export function buildInvoices(specs: InvoiceSpec[], ctx: BuildContext) {
  const invoices: Invoice[] = [];
  const goodsReceipts: GoodsReceipt[] = [];
  specs.forEach((s, i) => {
    const { invoice, grn } = buildInvoice(s, ctx, i);
    invoices.push(invoice);
    if (grn) goodsReceipts.push(grn);
  });
  return { invoices, goodsReceipts };
}

// ---------- Background invoices (volume around the hero cases) ----------

export const backgroundSpecs: InvoiceSpec[] = [
  // ---------- All-pass invoices ----------
  { no: 'LGT-26-5501', sup: 'SUP-01', po: '4500012111', src: 'EDI', status: 'payables_queue', vessel: VESSELS.seaMeridian, voyage: 'SM041E', port: 'Singapore', recv: '2026-11-24T08:12:00',
    lines: [['Discharge / load (20ft)', 420, 'move', 82], ['Discharge / load (40ft)', 310, 'move', 118]] },
  { no: 'LGT-26-5508', sup: 'SUP-01', po: '4500012111', src: 'EDI', status: 'payables_queue', vessel: VESSELS.harborCrest, voyage: 'HC118W', port: 'Singapore', recv: '2026-11-27T10:40:00',
    lines: [['Discharge / load (20ft)', 380, 'move', 82], ['Discharge / load (40ft)', 260, 'move', 118]] },
  { no: 'KBT-26-3365', sup: 'SUP-02', po: '4500012112', src: 'EDI', status: 'payables_queue', vessel: VESSELS.orientLumen, voyage: 'OL207E', port: 'Port Klang', recv: '2026-11-25T06:55:00',
    lines: [['Discharge / load (20ft)', 510, 'move', 74], ['Discharge / load (40ft)', 290, 'move', 106]] },
  { no: 'GCS-26-0897', sup: 'SUP-03', po: '4500012113', src: 'Email', status: 'payables_queue', vessel: VESSELS.coralStrait, voyage: 'CS033W', port: 'Jebel Ali', recv: '2026-11-26T12:05:00',
    lines: [['Agency fee per call', 1, 'call', 1450], ['Documentation', 1, 'call', 160]] },
  { no: 'GCS-26-0904', sup: 'SUP-03', po: '4500012121', src: 'Email', status: 'payables_queue', vessel: VESSELS.equatorDawn, voyage: 'ED012E', port: 'Jebel Ali', recv: '2026-11-29T09:30:00',
    lines: [['Husbandry (crew change)', 2, 'event', 380]] },
  { no: 'SMF-26-7731', sup: 'SUP-04', po: '4500012114', src: 'SharePoint', status: 'payables_queue', vessel: VESSELS.jadeHorizon, voyage: 'JH090E', port: 'Singapore', recv: '2026-11-23T15:20:00',
    lines: [['VLSFO (Platts + premium)', 450, 'MT', 612], ['Barge delivery', 1, 'delivery', 950]] },
  { no: 'SMF-26-7752', sup: 'SUP-04', po: '4500012120', src: 'SharePoint', status: 'payables_queue', vessel: VESSELS.seaMeridian, voyage: 'SM041E', port: 'Singapore', recv: '2026-12-01T11:10:00',
    lines: [['MGO (Platts + premium)', 60, 'MT', 784], ['Barge delivery', 1, 'delivery', 950]] },
  { no: 'CHL-26-0441', sup: 'SUP-05', po: '4500012115', src: 'Email', status: 'payables_queue', vessel: VESSELS.coralStrait, voyage: 'CS033W', port: 'Mombasa', recv: '2026-11-28T07:45:00',
    lines: [['Mombasa – Nairobi (40ft)', 18, 'trip', 1180], ['Mombasa – Nairobi (20ft)', 6, 'trip', 920]] },
  { no: 'YSD-26-2201', sup: 'SUP-06', po: '4500012116', src: 'EDI', status: 'payables_queue', vessel: VESSELS.orientLumen, voyage: 'OL207E', port: 'Qingdao', recv: '2026-11-18T03:30:00',
    lines: [['Lift on / lift off', 240, 'lift', 28], ['Container washing', 60, 'unit', 18]] },
  { no: 'MFL-26-1170', sup: 'SUP-07', po: '4500012117', src: 'EDI', status: 'payables_queue', vessel: VESSELS.straitsRunner, voyage: 'SR522S', port: 'Port Klang', recv: '2026-11-30T13:00:00',
    lines: [['Slot Port Klang – Singapore (40ft)', 120, 'FEU', 220.8], ['Reefer surcharge', 14, 'unit', 90]] },
  { no: 'KPS-26-0318', sup: 'SUP-08', po: '4500012118', src: 'Email', status: 'payables_queue', vessel: VESSELS.equatorDawn, voyage: 'ED012E', port: 'Mombasa', recv: '2026-11-22T10:15:00',
    lines: [['Agency fee per call', 1, 'call', 1250], ['Customs documentation', 1, 'call', 210]] },
  { no: 'KBT-26-3390', sup: 'SUP-02', po: '4500012122', src: 'EDI', status: 'payables_queue', vessel: VESSELS.harborCrest, voyage: 'HC118W', port: 'Port Klang', recv: '2026-12-02T05:50:00',
    lines: [['Shifting on board', 38, 'move', 45]] },
  { no: 'LGT-26-5526', sup: 'SUP-01', po: '4500012119', src: 'EDI', status: 'payables_queue', vessel: VESSELS.jadeHorizon, voyage: 'JH090E', port: 'Singapore', recv: '2026-12-03T08:25:00',
    lines: [['Reefer plug-in', 96, 'day', 32]] },
  { no: 'YSD-26-2234', sup: 'SUP-06', po: '4500012116', src: 'EDI', status: 'processing', vessel: VESSELS.harborCrest, voyage: 'HC119E', port: 'Qingdao', recv: '2026-12-07T04:10:00',
    lines: [['Lift on / lift off', 180, 'lift', 28]] },
  { no: 'MFL-26-1201', sup: 'SUP-07', po: '4500012117', src: 'Email', status: 'processing', vessel: VESSELS.straitsRunner, voyage: 'SR523N', port: 'Port Klang', recv: '2026-12-07T06:35:00',
    lines: [['Slot Port Klang – Singapore (20ft)', 90, 'TEU', 134.4]] },

  // ---------- Invoices with findings ----------
  { no: 'KBT-26-3381', sup: 'SUP-02', po: '4500012112', src: 'Email', status: 'needs_action', vessel: VESSELS.seaMeridian, voyage: 'SM042W', port: 'Port Klang', recv: '2026-12-04T09:05:00',
    lines: [['Discharge / load (40ft)', 340, 'move', 106]], grnQtys: null,
    checks: {
      'm-qty': ['fail', 'No receipt reference on the invoice, and no terminal receipt exists yet for SM042W, so billed quantity cannot be confirmed.'],
    },
    suggest: { action: 'send_back', rationale: 'Ask the terminal to resend with the receipt (EIR) reference for voyage SM042W.' } },
  { no: 'GCS-26-0912', sup: 'SUP-03', po: '4500012113', src: 'Email', status: 'escalated', placedBy: 'person', vessel: VESSELS.jadeHorizon, voyage: 'JH091W', port: 'Jebel Ali', recv: '2026-12-02T14:20:00',
    lines: [['Agency fee per call', 1, 'call', 1600], ['Documentation', 1, 'call', 160]],
    checks: {
      'k-rates': ['fail', 'Agency fee billed at USD 1,600; contract rate is USD 1,450. The temporary USD 1,600 approval ended on 31 Oct 2026.', undefined, { pct: (150 / 1450) * 100, amount: 150, base: 1450 }],
    },
    suggest: { action: 'escalate', rationale: 'Overbilling depends on whether the temporary rate was extended. Needs a manager decision.' } },
  { no: 'SMF-26-7745', sup: 'SUP-04', po: '4500012114', src: 'SharePoint', status: 'escalated', vessel: VESSELS.orientLumen, voyage: 'OL208W', port: 'Singapore', recv: '2026-12-03T16:40:00',
    lines: [['VLSFO (Platts + premium)', 900, 'MT', 612], ['Barge delivery', 1, 'delivery', 950]],
    checks: {
      'm-balance': ['fail', 'Invoice is USD 551,750 but only USD 520,000 is left on 4500012114.'],
    },
    suggest: { action: 'escalate', rationale: 'Delivered fuel is receipted, but the PO is exhausted. A PO top-up needs manager approval.' } },
  { no: 'CHL-26-0458', sup: 'SUP-05', po: '4500012115', src: 'Email', status: 'needs_action', vessel: VESSELS.equatorDawn, voyage: 'ED013W', port: 'Mombasa', recv: '2026-12-05T07:15:00',
    lines: [['Mombasa – Nairobi (40ft)', 24, 'trip', 1180]], grnQtys: [21],
    checks: {
      'm-qty': ['fail', 'Billed 24 trips, but only 21 trips are confirmed by delivery receipts.', undefined, { pct: (3 / 21) * 100 }],
    },
    suggest: { action: 'send_back', rationale: 'Request a credit note for 3 trips (USD 3,540) or proof of delivery.' } },
  { no: 'YSD-26-2210', sup: 'SUP-06', po: '4500012116', src: 'EDI', status: 'on_hold', placedBy: 'agents',
    hold: { reason: 'Awaiting supplier response', comment: 'Duplicate invoice number: same amount, PO and voyage as YSD-26-2201, already paid on 18 Nov. Held until the depot confirms.', since: '2026-12-01T02:48:00', by: 'Completeness agent' }, vessel: VESSELS.orientLumen, voyage: 'OL207E', port: 'Qingdao', recv: '2026-12-01T02:45:00',
    lines: [['Lift on / lift off', 240, 'lift', 28], ['Container washing', 60, 'unit', 18]],
    checks: {
      'c-dupno': ['fail', 'Same amount, PO and voyage as YSD-26-2201, already paid on 18 Nov.'],
    },
    suggest: { action: 'escalate', rationale: 'Likely duplicate. Block payment and confirm with the depot.' } },
  { no: 'MFL-26-1187', sup: 'SUP-07', po: '4500012117', src: 'EDI', status: 'on_hold',
    hold: { reason: 'Awaiting supplier response', comment: 'Reached out to supplier on 3 Dec, awaiting revised invoice', since: '2026-12-03T15:10:00', followUp: '2026-12-08', by: 'Priya Nair' }, vessel: VESSELS.straitsRunner, voyage: 'SR522N', port: 'Port Klang', recv: '2026-12-03T12:30:00',
    lines: [['Slot Port Klang – Singapore (40ft)', 200, 'FEU', 230]],
    checks: {
      'k-discount': ['fail', 'Volume passed 5,000 units on 14 Oct. The 4% tier discount (USD 1,840) was not applied.'],
    },
    suggest: { action: 'send_back', rationale: 'Ask for a revised invoice with the 4% volume discount.' } },
  { no: 'KPS-26-0333', sup: 'SUP-08', po: '4500012118', src: 'Email', status: 'needs_action', vessel: VESSELS.coralStrait, voyage: 'CS034E', port: 'Mombasa', recv: '2026-12-06T10:50:00',
    lines: [['Agency fee per call', 1, 'call', 1250], ['Customs documentation', 1, 'call', 210]],
    checks: {
      'p-bank': ['fail', 'Remittance account differs from the supplier master. No verified change request on file.'],
      'm-balance': ['review', 'Only USD 7,500 is left on 4500012118; about 5 more calls can be billed.'],
    },
    suggest: { action: 'escalate', rationale: 'Possible bank-detail fraud. Hold payment and escalate.' } },
  { no: 'LGT-26-5520', sup: 'SUP-01', po: '4500012111', src: 'EDI', status: 'on_hold',
    hold: { reason: 'Awaiting internal clarification', comment: 'Asked Procurement to confirm TRA-1011 covers voyage SM042W', since: '2026-12-05T10:30:00', followUp: '2026-12-12', by: 'Priya Nair' }, vessel: VESSELS.seaMeridian, voyage: 'SM042W', port: 'Singapore', recv: '2026-12-04T05:20:00',
    lines: [['Discharge / load (20ft)', 300, 'move', 82], ['Discharge / load (40ft)', 280, 'move', 126]],
    checks: {
      'k-approvals': ['review', '40ft move billed at USD 126 instead of USD 118. A peak-season approval (TRA-1011) covers this until 31 Dec.'],
    },
    suggest: { action: 'override', rationale: 'Rate is covered by the email approval TRA-1011. Override and reference it.' } },
  { no: 'KBT-26-3402', sup: 'SUP-02', taxId: '', po: '4500012122', src: 'Manual', status: 'needs_action', vessel: VESSELS.orientLumen, voyage: 'OL208W', port: 'Port Klang', recv: '2026-12-05T11:00:00',
    lines: [['Shifting on board', 52, 'move', 45]],
    checks: {
    },
    suggest: { action: 'override', rationale: 'SST number is missing on the invoice but is on the supplier master. Low value: enter it and override with a note.' } },
  { no: 'LGT-26-5531', sup: 'SUP-01', po: '4500012119', src: 'EDI', status: 'needs_action', vessel: VESSELS.harborCrest, voyage: 'HC119E', port: 'Singapore', recv: '2026-12-06T08:00:00',
    lines: [['Reefer plug-in', 230, 'day', 32]], grnQtys: [175],
    checks: {
      'm-qty': ['fail', 'Billed 230 reefer days; terminal logs show 175.', undefined, { pct: (55 / 175) * 100 }],
      'p-amount': ['review', 'Reefer days are 3.4× the 12-month average for this vessel.', undefined, { multiple: 3.4 }],
    },
    suggest: { action: 'escalate', rationale: 'Quantity gap and an unusual spike. Escalate for a decision.' } },
];