import type {
  ExceptionCategory, CheckOutcome, CheckResult, CheckStage, CorrectableField, Invoice, StageChecks, SupplierType,
} from '../types';

export const CHECK_STAGES: CheckStage[] = ['completeness', 'contract', 'threeWay', 'pattern'];
export const LATER_STAGES = ['contract', 'threeWay', 'pattern'] as const;

export const stageLabel: Record<CheckStage, string> = {
  completeness: 'Completeness check',
  contract: 'Contract check',
  threeWay: '3-way match',
  pattern: 'Pattern watch',
};
export const stageShort: Record<CheckStage, string> = {
  completeness: 'Complete',
  contract: 'Contract',
  threeWay: '3-way',
  pattern: 'Pattern',
};

/** Receipt document that confirms the goods or service, per supplier type. */
export const RECEIPT_DOC_TYPE: Record<SupplierType, string> = {
  terminal: 'Terminal Departure Report',
  'port-agent': 'Statement of Facts',
  haulier: 'Proof of Delivery',
  feeder: 'Feeder Loading Report',
  depot: 'Depot Repair Completion',
  bunker: 'Bunker Delivery Note',
};

// ---------- Completeness: data-driven over the mandatory header fields ----------

type HeaderField = CorrectableField | 'port';
export const COMPLETENESS_FIELDS: { field: HeaderField; label: string }[] = [
  { field: 'poId', label: 'PO number' },
  { field: 'contractId', label: 'Contract reference' },
  { field: 'vessel', label: 'Vessel name' },
  { field: 'voyage', label: 'Voyage number' },
  { field: 'port', label: 'Port' },
  { field: 'serviceDate', label: 'Service date' },
  { field: 'supplierTaxId', label: 'Supplier tax ID' },
  { field: 'currency', label: 'Currency' },
];

const NOT_REQUIRED_BY_TYPE: Partial<Record<SupplierType, { fields: HeaderField[]; reason: string }>> = {
  depot: { fields: ['vessel', 'voyage'], reason: 'Not required for container depot services.' },
};

type HeaderSource = Pick<Invoice, HeaderField> & Pick<Partial<Invoice>, 'fieldSources'>;

export function completenessChecks(inv: HeaderSource, supplierType: SupplierType): CheckResult[] {
  const notRequired = NOT_REQUIRED_BY_TYPE[supplierType];
  return COMPLETENESS_FIELDS.map(({ field, label }) => {
    const id = `c-${field}`;
    if (notRequired?.fields.includes(field)) return { id, label, result: 'na', reason: notRequired.reason };
    const value = String(inv[field] ?? '').trim();
    const source = inv.fieldSources?.[field];
    return value
      ? { id, label, result: 'pass', reason: source ? `Not printed on the invoice. Taken from the ${source}: ${value}` : `Found: ${value}` }
      : { id, label, result: 'fail', reason: `${label} is blank on the invoice.` };
  });
}

/** Completeness fields that fail and the analyst could fill in. */
export const missingFields = (checks: CheckResult[]) =>
  checks
    .filter((c) => c.result === 'fail')
    .map((c) => COMPLETENESS_FIELDS.find((f) => `c-${f.field}` === c.id))
    .filter((f): f is { field: CorrectableField; label: string } => !!f && f.field !== 'port');

// ---------- Later stages: seeded results with overrides ----------

const DEFAULTS: Record<Exclude<CheckStage, 'completeness'>, Omit<CheckResult, 'result'>[]> = {
  contract: [
    { id: 'k-valid', label: 'Contract valid on service date', reason: 'The service date falls inside the contract validity period.' },
    { id: 'k-rates', label: 'Rates match rate card', reason: 'Every line is billed at the contracted rate.' },
    { id: 'k-discount', label: 'Volume discount applied', reason: 'The correct volume-discount tier has been applied.' },
    { id: 'k-surcharge', label: 'Surcharges allowed', reason: 'No surcharges outside the contract terms.' },
  ],
  threeWay: [
    { id: 'm-grn', label: 'GRN / service confirmation found', reason: 'A matching receipt document is linked.' },
    { id: 'm-po', label: 'Invoice matches PO lines', reason: 'Billed services match the PO description and unit.' },
    { id: 'm-qty', label: 'Billed ≤ confirmed quantity', reason: 'Billed quantity matches the confirmed quantity.' },
    { id: 'm-balance', label: 'Within PO balance', reason: 'The invoice fits within the remaining PO value.' },
  ],
  pattern: [
    { id: 'p-dup', label: 'No duplicate invoice', reason: 'No earlier invoice with the same number, amount and voyage.' },
    { id: 'p-amount', label: 'Amount in line with history', reason: 'Amount is within the normal range for this supplier and service.' },
    { id: 'p-sender', label: 'Sender matches records', reason: 'Received from the channel and sender on record.' },
    { id: 'p-timing', label: 'Arrival timing typical', reason: 'Arrived in line with this supplier’s usual billing cycle.' },
    { id: 'p-bank', label: 'Bank details unchanged', reason: 'Remittance bank account matches the supplier master.' },
  ],
};

export type CheckOverride = [CheckOutcome, string] | [CheckOutcome, string, CheckResult['evidence']];
export type CheckOverrides = Record<string, CheckOverride>;

/** Stages 2–4: everything passes unless overridden by check id. */
export function buildLaterChecks(overrides: CheckOverrides = {}): Omit<StageChecks, 'completeness'> {
  const out = {} as Omit<StageChecks, 'completeness'>;
  for (const stage of LATER_STAGES) {
    out[stage] = DEFAULTS[stage].map((c) => {
      const o = overrides[c.id];
      return o ? { ...c, result: o[0], reason: o[1], evidence: o[2] } : { ...c, result: 'pass' };
    });
  }
  return out;
}

export const notRunStage = (checks: CheckResult[]): CheckResult[] =>
  checks.map((c) => ({ ...c, result: 'not_run', reason: 'Not run: waiting for the completeness check.', evidence: undefined }));

/**
 * Assemble all four stages. If completeness fails, stages 2–4 are shown as "not run"
 * and their real results are kept in `deferred` until the analyst resolves it.
 */
export function assembleChecks(completeness: CheckResult[], later: Omit<StageChecks, 'completeness'>) {
  if (completeness.some((c) => c.result === 'fail')) {
    return {
      checks: {
        completeness,
        contract: notRunStage(later.contract),
        threeWay: notRunStage(later.threeWay),
        pattern: notRunStage(later.pattern),
      } as StageChecks,
      deferred: later,
    };
  }
  return { checks: { completeness, ...later } as StageChecks, deferred: undefined };
}

/** Worst result in a stage: fail > review > pass. na is ignored. */
export function stageOutcome(checks: CheckResult[]): CheckOutcome {
  const relevant = checks.filter((c) => c.result !== 'na');
  if (relevant.length && relevant.every((c) => c.result === 'not_run')) return 'not_run';
  if (relevant.some((c) => c.result === 'fail')) return 'fail';
  if (relevant.some((c) => c.result === 'review')) return 'review';
  return 'pass';
}

/** First finding across the stages, in stage order. */
export function firstFinding(checks: StageChecks) {
  for (const stage of CHECK_STAGES) {
    const f = checks[stage].find((c) => c.result === 'fail' || c.result === 'review');
    if (f) return { stage, check: f };
  }
  return undefined;
}

export const EXCEPTION_CATEGORIES: ExceptionCategory[] = [
  'Missing information', 'Rate variance', 'Quantity variance', 'PO limit', 'Unusual pattern', 'Duplicate',
];

/** Exception category of an invoice, from its first finding. undefined = no findings. */
export function exceptionCategory(inv: Pick<Invoice, 'checks'>): ExceptionCategory | undefined {
  const f = firstFinding(inv.checks);
  if (!f) return undefined;
  const id = f.check.id;
  if (f.stage === 'completeness' || id === 'm-grn') return 'Missing information';
  if (id.startsWith('k-')) return 'Rate variance';
  if (id === 'm-qty') return 'Quantity variance';
  if (id === 'm-balance' || id === 'm-po') return 'PO limit';
  if (id === 'p-dup') return 'Duplicate';
  return 'Unusual pattern';
}
