import { DEFAULT_RULES, RULE_FIELDS, ruleColumnLabel, type CheckRules, type RuleField } from './checkRules';
import type {
  ExceptionCategory, CheckOutcome, CheckResult, CheckStage, CorrectableField, FindingMetric, Invoice, RawFinding, StageChecks, SupplierType,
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

type HeaderField = RuleField;
/** The fields the Completeness check looks at (the rows of the Validation engine's mandatory-field matrix). */
export const COMPLETENESS_FIELDS = RULE_FIELDS;

type HeaderSource = Pick<Invoice, HeaderField> & Pick<Partial<Invoice>, 'fieldSources'>;

/** One result per field: present, missing, or not required for this supplier type by the check rules. */
export function completenessChecks(inv: HeaderSource, supplierType: SupplierType, rules: CheckRules = DEFAULT_RULES): CheckResult[] {
  return COMPLETENESS_FIELDS.map(({ field, label }) => {
    const id = `c-${field}`;
    if (!rules[supplierType][field]) {
      return { id, label, result: 'na', reason: `Not required for ${ruleColumnLabel(supplierType).toLowerCase()} invoices (Validation engine).` };
    }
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

/** Completeness checks beyond the mandatory-field matrix. */
export const COMPLETENESS_EXTRAS: Omit<CheckResult, 'result'>[] = [
  { id: 'c-dupno', label: 'Duplicate invoice number', reason: 'No earlier invoice from this supplier with the same number, amount and voyage.' },
  { id: 'c-master', label: 'Supplier matches master record', reason: 'Supplier name, tax ID and address match the supplier master.' },
];

/** Stages 2–4, in the order shown on every invoice and in the Validation engine. */
export const LATER_DEFAULTS: Record<Exclude<CheckStage, 'completeness'>, Omit<CheckResult, 'result'>[]> = {
  contract: [
    { id: 'k-valid', label: 'Contract valid on service date', reason: 'The service date falls inside the contract validity period.' },
    { id: 'k-rates', label: 'Rate matches rate card', reason: 'Every line is billed at the contracted rate.' },
    { id: 'k-addenda', label: 'Addenda applied', reason: 'Rates reflect every signed addendum in force on the service date.' },
    { id: 'k-approvals', label: 'Time-bound rate approvals applied', reason: 'No time-bound rate approval affects this invoice.' },
    { id: 'k-discount', label: 'Volume-discount tier applied', reason: 'The correct volume-discount tier has been applied.' },
    { id: 'k-terms', label: 'Currency and payment terms match', reason: 'Currency and 30-day payment terms match the contract.' },
  ],
  threeWay: [
    { id: 'm-qty', label: 'Quantity matches service confirmation', reason: 'Billed quantity matches the GRN / service confirmation.' },
    { id: 'm-po', label: 'Amount matches PO', reason: 'Billed services and amounts match the PO.' },
    { id: 'm-balance', label: 'PO balance not exceeded', reason: 'The invoice fits within the remaining PO value.' },
  ],
  pattern: [
    { id: 'p-amount', label: 'Amount versus supplier history', reason: 'Amount is within the normal range for this supplier and service.' },
    { id: 'p-sender', label: 'Sender matches supplier record', reason: 'Received from the channel and sender on record.' },
    { id: 'p-timing', label: 'Invoice timing versus usual cycle', reason: 'Arrived in line with this supplier’s usual billing cycle.' },
    { id: 'p-bank', label: 'Bank details changed', reason: 'Remittance bank account matches the supplier master.' },
  ],
};

export type CheckOverride = [CheckOutcome, string] | [CheckOutcome, string, CheckResult['evidence']] | [CheckOutcome, string, CheckResult['evidence'], FindingMetric];
export type CheckOverrides = Record<string, CheckOverride>;

/** Stages 2–4: everything passes unless overridden by check id. */
export function buildLaterChecks(overrides: CheckOverrides = {}): Omit<StageChecks, 'completeness'> {
  const out = {} as Omit<StageChecks, 'completeness'>;
  for (const stage of LATER_STAGES) {
    out[stage] = LATER_DEFAULTS[stage].map((c) => {
      const o = overrides[c.id];
      return o ? { ...c, result: o[0], reason: o[1], evidence: o[2] } : { ...c, result: 'pass' };
    });
  }
  return out;
}

/** Completeness: the mandatory-field results plus duplicate and supplier-master checks. */
export function completenessStage(inv: HeaderSource, supplierType: SupplierType, rules: CheckRules = DEFAULT_RULES, overrides: CheckOverrides = {}): CheckResult[] {
  return [
    ...completenessChecks(inv, supplierType, rules),
    ...COMPLETENESS_EXTRAS.map((c): CheckResult => {
      const o = overrides[c.id];
      return o ? { ...c, result: o[0], reason: o[1], evidence: o[2] } : { ...c, result: 'pass' };
    }),
  ];
}

/** Raw findings to keep on the invoice, so the validation engine can re-judge them later. */
export const toFindings = (overrides: CheckOverrides = {}): Record<string, RawFinding> =>
  Object.fromEntries(Object.entries(overrides).map(([id, o]) => [id, { result: o[0], reason: o[1], evidence: o[2], metric: o[3] }]));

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

/** Worst result in a stage: fail > review > pass. na is ignored; a stage that is entirely na is na (turned off). */
export function stageOutcome(checks: CheckResult[]): CheckOutcome {
  const relevant = checks.filter((c) => c.result !== 'na');
  if (checks.length && !relevant.length) return 'na';
  if (relevant.length && relevant.every((c) => c.result === 'not_run')) return 'not_run';
  if (relevant.some((c) => c.result === 'fail')) return 'fail';
  if (relevant.some((c) => c.result === 'review')) return 'review';
  return 'pass';
}

/** First finding across the stages, in stage order. Real findings come before highlight-only warnings. */
export function firstFinding(checks: StageChecks) {
  for (const warnings of [false, true]) {
    for (const stage of CHECK_STAGES) {
      const f = checks[stage].find((c) => (c.result === 'fail' || c.result === 'review') && !!c.highlightOnly === warnings);
      if (f) return { stage, check: f };
    }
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
  if (id === 'c-dupno') return 'Duplicate';
  if (f.stage === 'completeness') return 'Missing information';
  if (id.startsWith('k-')) return 'Rate variance';
  if (id === 'm-qty') return 'Quantity variance';
  if (id === 'm-balance' || id === 'm-po') return 'PO limit';
  return 'Unusual pattern';
}

/** Fingerprint of the four stage outcomes, e.g. "fail,not_run,not_run,not_run". */
export const outcomesKey = (checks: StageChecks) => CHECK_STAGES.map((st) => stageOutcome(checks[st])).join(',');
