/**
 * Deterministic generated history (Sep–Nov 2026) so the Insights dashboard can compare months.
 * Rules that keep the hero story intact:
 *  - November has no generated overbilling: November's overbilling is only H4 + H7 (USD 28,152.00).
 *  - Exactly one duplicate per month in Sep and Nov, two in Oct.
 *  - Shandong Ocean Agency bills about USD 9,200 once a month, always in the last week.
 */
import type { Contract, PurchaseOrder, Supplier, SupplierType } from '../types';
import { addDays, addMinutes, DEMO_TODAY_ISO } from './demoClock';
import type { InvoiceSpec } from './invoices';
import { PEOPLE, VESSELS } from './names';

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SUPPLIER_PREFIX: Record<string, string> = {
  'SUP-H1': 'STS', 'SUP-H2': 'KMA', 'SUP-H3': 'GIH', 'SUP-H4': 'BBF', 'SUP-H5': 'EAC', 'SUP-H6': 'SOA', 'SUP-H7': 'LCM',
  'SUP-01': 'LGT', 'SUP-02': 'KBT', 'SUP-03': 'GCS', 'SUP-04': 'SMF', 'SUP-05': 'CHL', 'SUP-06': 'YSD', 'SUP-07': 'MFL', 'SUP-08': 'KPS',
};

const PER_MONTH: Record<SupplierType, number> = { terminal: 6, bunker: 2, 'port-agent': 3, haulier: 4, depot: 3, feeder: 3 };
const MONTHS = [
  { key: '2026-09', days: 30, factor: 0.9 },
  { key: '2026-10', days: 31, factor: 1.0 },
  { key: '2026-11', days: 30, factor: 0.65 },
];
const QTY: Record<string, [number, number]> = {
  move: [150, 500], TEU: [40, 200], FEU: [40, 150], call: [1, 1], event: [1, 3], 'tug job': [1, 2], movement: [1, 2],
  MT: [300, 900], delivery: [1, 1], trip: [8, 25], hour: [2, 10], day: [40, 150], lift: [100, 250], unit: [30, 200],
  'TEU-day': [500, 2000],
};
const VESSEL_LIST = Object.values(VESSELS).filter((v) => v !== VESSELS.bengalTrader);

type Category = 'missing' | 'rate' | 'qty' | 'po' | 'pattern';

export function buildHistorySpecs(suppliers: Supplier[], contracts: Contract[], purchaseOrders: PurchaseOrder[]): InvoiceSpec[] {
  const rnd = mulberry32(2026);
  const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const pad = (n: number) => String(n).padStart(2, '0');
  const specs: InvoiceSpec[] = [];
  let counter = 4000;

  for (const month of MONTHS) {
    const isNov = month.key === '2026-11';
    const monthSpecs: InvoiceSpec[] = [];
    for (const sup of suppliers) {
      const po = purchaseOrders.find((p) => p.supplierId === sup.id);
      const contract = contracts.find((c) => c.id === po?.contractId);
      if (!po || !contract) continue;
      const isShandong = sup.id === 'SUP-H6';
      const n = isShandong ? 1 : Math.max(1, Math.round(PER_MONTH[sup.type] * month.factor));

      for (let k = 0; k < n; k++) {
        const day = isShandong ? int(24, month.days) : int(1, month.days - 2);
        const invoiceDate = `${month.key}-${pad(day)}`;
        const recv = addMinutes(addDays(invoiceDate, int(0, 2)), int(0, 8 * 60));
        const no = `${SUPPLIER_PREFIX[sup.id]}-26-${counter++}`;

        // Lines from the contract rate card at contract rates.
        let lines: InvoiceSpec['lines'];
        if (isShandong) {
          lines = [['Port agency and husbandry services', 1, 'lump sum', Math.round(9200 * (0.92 + rnd() * 0.16))]];
        } else {
          const items = contract.rateCard.slice(0, Math.min(contract.rateCard.length, int(1, 2)));
          lines = items.map((r) => {
            const [lo, hi] = QTY[r.unit] ?? [1, 5];
            return [r.item, int(lo, hi), r.unit, r.rate];
          });
        }
        const depot = sup.type === 'depot';
        const spec: InvoiceSpec = {
          no, sup: sup.id, po: po.id, src: pick(['EDI', 'EDI', 'Email', 'Email', 'SharePoint']), status: 'payables_queue',
          vessel: depot ? '' : pick(VESSEL_LIST), voyage: depot ? '' : `${int(10, 99)}${pick(['E', 'W', 'N', 'S'])}`.padStart(5, '0'),
          port: sup.port, recv, invoiceDate, historical: true, lines,
        };

        // About 1 in 4 invoices had a finding (duplicates are added separately below).
        const roll = rnd();
        if (roll < 0.25 && !isShandong) {
          const cats: Category[] = isNov ? ['missing', 'missing', 'rate', 'po', 'pattern'] : ['missing', 'rate', 'rate', 'qty', 'po', 'pattern'];
          applyException(spec, pick(cats), isNov, { int, rnd });
        } else {
          spec.clearedBy = 'agents';
          spec.clearedByName = 'Agents';
          spec.clearedAt = addMinutes(recv, int(3, 25));
        }
        monthSpecs.push(spec);
      }
    }

    // Duplicates: re-sent copies of an earlier invoice, blocked by pattern watch.
    const dupCount = month.key === '2026-10' ? 2 : 1;
    const candidates = monthSpecs.filter((s) => s.clearedBy === 'agents' && !s.sup.startsWith('SUP-H6'));
    for (let d = 0; d < dupCount; d++) {
      const orig = candidates[int(0, candidates.length - 1)];
      const recv = addMinutes(orig.recv, int(3, 9) * 24 * 60);
      monthSpecs.push({
        ...orig, no: `${SUPPLIER_PREFIX[orig.sup]}-26-${counter++}`, recv, invoiceDate: orig.invoiceDate,
        src: orig.src === 'EDI' ? 'Email' : 'EDI', status: 'rejected',
        clearedBy: undefined, clearedByName: undefined, clearedAt: undefined,
        closedAt: addMinutes(recv, 26 * 60),
        checks: { 'p-dup': ['fail', `Same amount, PO and voyage as ${orig.no}, already in the Payables queue.`] },
        comment: { by: PEOPLE.analyst, text: `Rejected as duplicate of ${orig.no}.`, at: addMinutes(recv, 26 * 60) },
      });
    }

    // Payment runs: paid on the due date if that is before today; ~12% of November stays unpaid (overdue).
    for (const s of monthSpecs) {
      if (s.status !== 'payables_queue') continue;
      const due = addDays(s.invoiceDate!, 30);
      const overdue = isNov && rnd() < 0.35;
      if (due < DEMO_TODAY_ISO && !overdue) s.paidOn = due;
    }
    specs.push(...monthSpecs);
  }
  return specs;
}

function applyException(spec: InvoiceSpec, cat: Category, isNov: boolean, r: { int: (a: number, b: number) => number; rnd: () => number }) {
  const analystAt = addMinutes(spec.recv, r.int(1, 3) * 24 * 60 + r.int(0, 300));
  const managerAt = addMinutes(spec.recv, r.int(3, 6) * 24 * 60 + r.int(0, 300));
  const clear = (by: 'analyst' | 'manager', at: string, text: string) => {
    spec.clearedBy = by;
    spec.clearedByName = by === 'analyst' ? PEOPLE.analyst : PEOPLE.manager;
    spec.clearedAt = at;
    spec.closedAt = at;
    spec.comment = { by: spec.clearedByName, text, at };
  };
  const [desc, qty, unit, rate] = spec.lines[0];

  if (cat === 'missing') {
    if (spec.vessel) spec.voyage = '';
    else spec.taxId = '';
    spec.overridden = 'Confirmed with the supplier by phone.';
    clear('analyst', analystAt, 'Missing field confirmed with the supplier; override and continue.');
  } else if (cat === 'rate') {
    const billed = Math.round(rate * (1.04 + r.rnd() * 0.06) * 100) / 100;
    spec.lines = [[desc, qty, unit, billed], ...spec.lines.slice(1)];
    const over = Math.round(qty * (billed - rate) * 100) / 100;
    const creditNote = !isNov && r.rnd() < 0.6;
    spec.checks = { 'k-rates': [creditNote ? 'fail' : 'review', `Billed ${billed.toFixed(2)} per ${unit}; contract rate is ${rate.toFixed(2)}.`] };
    if (creditNote) {
      spec.status = 'sent_back';
      spec.overbilled = over;
      spec.closedAt = analystAt;
      spec.comment = { by: PEOPLE.analyst, text: `Credit note requested for USD ${over.toFixed(2)}.`, at: analystAt };
    } else {
      clear('analyst', analystAt, 'Rate confirmed against an approved surcharge.');
    }
  } else if (cat === 'qty') {
    const short = Math.max(1, Math.round(qty * (0.03 + r.rnd() * 0.05)));
    spec.grnQtys = [qty - short, ...spec.lines.slice(1).map((l) => l[1])];
    spec.checks = { 'm-qty': ['fail', `Billed ${qty} ${unit}; the receipt confirms ${qty - short}.`] };
    spec.status = 'sent_back';
    spec.overbilled = Math.round(short * rate * 100) / 100;
    spec.closedAt = analystAt;
    spec.comment = { by: PEOPLE.analyst, text: `Quantity disputed: ${short} ${unit} not confirmed.`, at: analystAt };
  } else if (cat === 'po') {
    spec.checks = { 'm-balance': ['fail', 'Invoice exceeds the remaining PO balance.'] };
    clear('manager', managerAt, 'Approved with a PO uplift.');
  } else {
    spec.checks = { 'p-amount': ['review', 'Amount is well above this supplier’s usual range.'] };
    clear('manager', managerAt, 'Verified by phone with the supplier; approved.');
  }
}
