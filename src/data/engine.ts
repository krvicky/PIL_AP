/**
 * The Validation engine: which checks the agents run, their thresholds, and what happens when one fails.
 * Pure functions only. The store applies the results.
 *
 * Defaults reproduce the seven hero invoices exactly. Two deliberate choices make that work:
 * PO balance and pattern signals escalate automatically only above USD 10,000, otherwise they go to the analyst.
 */
import type {
  CheckOutcome, CheckResult, CheckStage, Contract, HoldReason, Invoice, InvoiceStatus, PurchaseOrder, StageChecks,
  SuggestedAction, Supplier, SupplierType,
} from '../types';
import { AGENT_ROLE } from './agents';
import { DEFAULT_RULES, RULE_COLUMNS, type CheckRules } from './checkRules';
import { CHECK_STAGES, COMPLETENESS_EXTRAS, COMPLETENESS_FIELDS, completenessChecks, LATER_DEFAULTS, LATER_STAGES, notRunStage } from './checks';
import { BUYER } from './names';

// ---------------------------------------------------------------- Responses

export type ResponseKind = 'highlight' | 'review' | 'ask_info' | 'draft_email' | 'hold' | 'escalate';
export const RESPONSES: { kind: ResponseKind; label: string; hint: string }[] = [
  { kind: 'highlight', label: 'Highlight only', hint: 'Continues to the next stage with an amber flag' },
  { kind: 'review', label: 'Send to analyst for review', hint: 'Stops in the Invoice queue' },
  { kind: 'ask_info', label: 'Ask for additional information', hint: 'Agent drafts an internal request; analyst confirms' },
  { kind: 'draft_email', label: 'Draft email to supplier', hint: 'Agent drafts a send-back, credit note request or dispute; analyst confirms' },
  { kind: 'hold', label: 'Put on hold', hint: 'Moves to On hold with the reason filled in' },
  { kind: 'escalate', label: 'Escalate to manager automatically', hint: 'Goes straight to the manager with the agent narrative' },
];
export const RESPONSE_LABEL = Object.fromEntries(RESPONSES.map((r) => [r.kind, r.label])) as Record<ResponseKind, string>;
const PRIORITY: Record<ResponseKind, number> = { highlight: 0, review: 1, ask_info: 2, draft_email: 3, hold: 4, escalate: 5 };

// ---------------------------------------------------------------- Checks and thresholds

export type EngineCheckId =
  | 'c-mandatory' | 'c-dupno' | 'c-master'
  | 'k-valid' | 'k-rates' | 'k-addenda' | 'k-approvals' | 'k-discount' | 'k-terms'
  | 'm-qty' | 'm-po' | 'm-balance'
  | 'p-amount' | 'p-sender' | 'p-timing' | 'p-bank';

export type ThresholdKey =
  | 'rateTolPct' | 'rateTolAbs' | 'contractExpiryDays'
  | 'amountTolPct' | 'amountTolAbs'
  | `qtyTol.${SupplierType}` | 'poWarnPct'
  | 'amountMultiple' | 'timingWindowDays' | 'minHistory'
  | 'managerApprovalAbove' | 'touchlessLimit' | 'ageAmberDays' | 'ageRedDays';

export interface ThresholdMeta { label: string; unit: string; min: number; max: number; step: number; default: number }
const qty = (type: SupplierType, def: number): [ThresholdKey, ThresholdMeta] =>
  [`qtyTol.${type}`, { label: `${RULE_COLUMNS.find((c) => c.type === type)!.label}`, unit: '%', min: 0, max: 10, step: 0.1, default: def }];
export const THRESHOLDS: Record<ThresholdKey, ThresholdMeta> = Object.fromEntries<ThresholdMeta>([
  ['rateTolPct', { label: 'Rate tolerance', unit: '%', min: 0, max: 20, step: 0.5, default: 0 }],
  ['rateTolAbs', { label: 'Rate tolerance per line', unit: 'USD', min: 0, max: 1000, step: 5, default: 0 }],
  ['contractExpiryDays', { label: 'Expiry warning before end date', unit: 'days', min: 0, max: 180, step: 1, default: 30 }],
  ['amountTolPct', { label: 'Amount tolerance vs PO', unit: '%', min: 0, max: 20, step: 0.5, default: 0 }],
  ['amountTolAbs', { label: 'Amount tolerance vs PO', unit: 'USD', min: 0, max: 5000, step: 50, default: 0 }],
  qty('terminal', 0), qty('port-agent', 0), qty('haulier', 0), qty('feeder', 0), qty('depot', 0), qty('bunker', 0.5),
  ['poWarnPct', { label: 'Warn at PO consumed', unit: '%', min: 50, max: 100, step: 1, default: 90 }],
  ['amountMultiple', { label: 'Flag above', unit: '× 12-month average', min: 1, max: 10, step: 0.5, default: 3 }],
  ['timingWindowDays', { label: 'Timing window outside usual cycle', unit: 'days', min: 0, max: 30, step: 1, default: 7 }],
  ['minHistory', { label: 'Minimum history before pattern checks apply', unit: 'past invoices', min: 0, max: 24, step: 1, default: 6 }],
  ['managerApprovalAbove', { label: 'Manager approval required above', unit: 'USD', min: 0, max: 1_000_000, step: 10_000, default: 250_000 }],
  ['touchlessLimit', { label: 'Touchless limit', unit: 'USD', min: 0, max: 1_000_000, step: 10_000, default: 150_000 }],
  ['ageAmberDays', { label: 'Amber age alert after', unit: 'days', min: 1, max: 30, step: 1, default: 3 }],
  ['ageRedDays', { label: 'Red age alert after', unit: 'days', min: 1, max: 60, step: 1, default: 7 }],
]) as Record<ThresholdKey, ThresholdMeta>;
export type Thresholds = Record<ThresholdKey, number>;

export interface EngineCheckDef {
  id: EngineCheckId;
  stage: CheckStage;
  name: string;
  description: string;
  thresholds: ThresholdKey[];
}
const label = (id: string) => [...COMPLETENESS_EXTRAS, ...Object.values(LATER_DEFAULTS).flat()].find((c) => c.id === id)!.label;
export const ENGINE_CHECKS: EngineCheckDef[] = [
  { id: 'c-mandatory', stage: 'completeness', name: 'Mandatory fields', description: 'Required header fields are present, by supplier type.', thresholds: [] },
  { id: 'c-dupno', stage: 'completeness', name: label('c-dupno'), description: 'No earlier invoice with the same number, amount and voyage.', thresholds: [] },
  { id: 'c-master', stage: 'completeness', name: label('c-master'), description: 'Supplier name, tax ID and address match the supplier master.', thresholds: [] },
  { id: 'k-valid', stage: 'contract', name: label('k-valid'), description: 'The service date falls inside the contract period; warns when the contract is about to end.', thresholds: ['contractExpiryDays'] },
  { id: 'k-rates', stage: 'contract', name: label('k-rates'), description: 'Each line is billed at the rate card rate. The lower of the two tolerances applies.', thresholds: ['rateTolPct', 'rateTolAbs'] },
  { id: 'k-addenda', stage: 'contract', name: label('k-addenda'), description: 'Rates reflect every signed addendum in force on the service date.', thresholds: [] },
  { id: 'k-approvals', stage: 'contract', name: label('k-approvals'), description: 'Rates above contract are covered by an approved time-bound rate.', thresholds: [] },
  { id: 'k-discount', stage: 'contract', name: label('k-discount'), description: 'The volume-discount tier reached this year is applied.', thresholds: [] },
  { id: 'k-terms', stage: 'contract', name: label('k-terms'), description: 'Invoice currency and payment terms match the contract.', thresholds: [] },
  { id: 'm-qty', stage: 'threeWay', name: label('m-qty'), description: 'Billed quantity matches the GRN / service confirmation, by supplier type.', thresholds: RULE_COLUMNS.map((c) => `qtyTol.${c.type}` as ThresholdKey) },
  { id: 'm-po', stage: 'threeWay', name: label('m-po'), description: 'Billed services and amounts match the PO lines.', thresholds: ['amountTolPct', 'amountTolAbs'] },
  { id: 'm-balance', stage: 'threeWay', name: label('m-balance'), description: 'The invoice fits in the PO; warns as the PO nears its limit.', thresholds: ['poWarnPct'] },
  { id: 'p-amount', stage: 'pattern', name: label('p-amount'), description: 'Amount compared with the supplier’s 12-month average.', thresholds: ['amountMultiple', 'minHistory'] },
  { id: 'p-sender', stage: 'pattern', name: label('p-sender'), description: 'Sender address and channel match the supplier record.', thresholds: [] },
  { id: 'p-timing', stage: 'pattern', name: label('p-timing'), description: 'Arrival compared with the supplier’s usual billing cycle.', thresholds: ['timingWindowDays'] },
  { id: 'p-bank', stage: 'pattern', name: label('p-bank'), description: 'Remittance bank details differ from the supplier master.', thresholds: [] },
];
export const APPROVAL_THRESHOLDS: ThresholdKey[] = ['managerApprovalAbove', 'touchlessLimit', 'ageAmberDays', 'ageRedDays'];

export interface CheckSetting {
  enabled: boolean;
  onFail: ResponseKind;
  /** Only for escalate: escalate only when the invoice amount exceeds this. null = always. */
  escalateAbove: number | null;
}
export interface EngineConfig {
  stages: Record<CheckStage, boolean>;
  checks: Record<EngineCheckId, CheckSetting>;
  /** Mandatory fields by supplier type (the matrix inside "Mandatory fields"). */
  mandatory: CheckRules;
  thresholds: Thresholds;
}

const on = (onFail: ResponseKind, escalateAbove: number | null = null): CheckSetting => ({ enabled: true, onFail, escalateAbove });
export const DEFAULT_ENGINE: EngineConfig = {
  stages: { completeness: true, contract: true, threeWay: true, pattern: true },
  checks: {
    'c-mandatory': on('draft_email'),
    'c-dupno': on('hold'),
    'c-master': on('review'),
    'k-valid': on('review'),
    'k-rates': on('draft_email'),
    'k-addenda': on('draft_email'),
    'k-approvals': on('review'),
    'k-discount': on('draft_email'),
    'k-terms': on('review'),
    'm-qty': on('draft_email'),
    'm-po': on('review'),
    'm-balance': on('escalate', 10_000),
    'p-amount': on('escalate', 10_000),
    'p-sender': on('escalate', 10_000),
    'p-timing': on('review'),
    'p-bank': on('escalate', 10_000),
  },
  mandatory: DEFAULT_RULES,
  thresholds: Object.fromEntries(Object.entries(THRESHOLDS).map(([k, m]) => [k, m.default])) as Thresholds,
};

/** Engine check that owns a check result (mandatory-field results belong to "Mandatory fields"). */
export const engineIdOf = (checkId: string): EngineCheckId =>
  (COMPLETENESS_FIELDS.some((f) => `c-${f.field}` === checkId) ? 'c-mandatory' : checkId) as EngineCheckId;

// ---------------------------------------------------------------- Evaluation

export interface EvalContext {
  supplier: Supplier;
  po?: PurchaseOrder;
  contract?: Contract;
  config: EngineConfig;
}

const usd = (n: number) => `USD ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtPct = (n: number) => `${n.toFixed(n < 10 ? 1 : 0)}%`;
const OFF = 'Turned off in the Validation engine.';
const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);

function judge(inv: Invoice, base: Omit<CheckResult, 'result'>, ctx: EvalContext): CheckResult {
  const { config, supplier, po, contract } = ctx;
  const t = config.thresholds;
  const raw = inv.findings?.[base.id];
  let r: CheckResult = raw
    ? { ...base, result: raw.result, reason: raw.reason, evidence: raw.evidence }
    : { ...base, result: 'pass' };
  const failing = r.result === 'fail' || r.result === 'review';
  const m = raw?.metric;

  switch (base.id) {
    case 'k-rates':
      if (failing && m?.amount !== undefined && m.base !== undefined) {
        const allowed = Math.min((t.rateTolPct / 100) * m.base, t.rateTolAbs);
        if (m.amount <= allowed) {
          r = { ...r, result: 'pass', reason: `Within tolerance: ${usd(m.amount)} over on a line, allowed ${usd(allowed)} (lower of ${t.rateTolPct}% and ${usd(t.rateTolAbs)}).` };
        }
      }
      break;
    case 'm-po':
      if (failing && m?.amount !== undefined && m.base !== undefined) {
        const allowed = Math.min((t.amountTolPct / 100) * m.base, t.amountTolAbs);
        if (m.amount <= allowed) r = { ...r, result: 'pass', reason: `Within tolerance: ${usd(m.amount)} difference, allowed ${usd(allowed)}.` };
      }
      break;
    case 'm-qty': {
      const tol = t[`qtyTol.${supplier.type}`];
      if (failing && m?.pct !== undefined && m.pct <= tol) {
        r = { ...r, result: 'pass', reason: `Within tolerance: ${fmtPct(m.pct)} difference, allowed ${tol}%.` };
      }
      break;
    }
    case 'p-amount':
      if (failing && m?.multiple !== undefined && m.multiple <= t.amountMultiple) {
        r = { ...r, result: 'pass', reason: `${m.multiple.toFixed(1)}× the 12-month average, within the ${t.amountMultiple}× threshold.` };
      }
      break;
    case 'p-timing':
      if (failing && m?.days !== undefined && m.days <= t.timingWindowDays) {
        r = { ...r, result: 'pass', reason: `${m.days} days outside the usual cycle, within the ${t.timingWindowDays}-day window.` };
      }
      break;
    case 'k-valid':
      // Warning only: the contract ends soon after the service date.
      if (r.result === 'pass' && contract && inv.serviceDate) {
        const left = daysBetween(inv.serviceDate, contract.validTo);
        if (left >= 0 && left <= t.contractExpiryDays) {
          r = { ...r, result: 'review', highlightOnly: true, reason: `Contract ${contract.id} ends on ${contract.validTo}, ${left} days after the service date (warning at ${t.contractExpiryDays} days).` };
        }
      }
      break;
    case 'm-balance':
      // Calculated live from the PO.
      if (po) {
        const after = po.consumedValue + inv.amount;
        const pct = (after / po.value) * 100;
        if (after > po.value) {
          r = { ...base, result: 'fail', reason: `${po.blanket ? 'Annual blanket PO' : 'PO'} ${po.id} (${usd(po.value)}) has ${usd(po.consumedValue)} consumed. This invoice takes it to ${usd(after)}, which is ${usd(after - po.value)} over the limit.` };
        } else if (pct >= t.poWarnPct) {
          r = { ...base, result: 'review', highlightOnly: true, reason: `PO ${po.id} would be ${pct.toFixed(1)}% used after this invoice (warning at ${t.poWarnPct}%). ${usd(po.value - after)} would be left.` };
        } else {
          r = { ...base, result: 'pass' };
        }
      }
      break;
  }

  // Pattern checks need enough history to be meaningful.
  if (base.id.startsWith('p-') && supplier.history12m.count < t.minHistory) {
    r = { ...base, result: 'na', reason: `Not enough history: ${supplier.history12m.count} past invoices (pattern checks need ${t.minHistory}).` };
  }
  return r;
}

const offIfDisabled = (c: CheckResult, enabled: boolean, stageOn: boolean): CheckResult =>
  stageOn && enabled ? c : { ...c, result: 'na', reason: stageOn ? OFF : 'Stage turned off in the Validation engine.', evidence: undefined, highlightOnly: undefined };

/** Configured response for a failed or flagged check, after the escalation condition. */
export function responseFor(check: CheckResult, amount: number, config: EngineConfig): ResponseKind {
  if (check.highlightOnly) return 'highlight';
  const s = config.checks[engineIdOf(check.id)];
  if (s.onFail === 'escalate' && s.escalateAbove !== null && amount <= s.escalateAbove) return 'review';
  return s.onFail;
}

/** Recompute an invoice's four stages from its raw findings and the engine settings. */
export function evaluateChecks(inv: Invoice, ctx: EvalContext): { checks: StageChecks; deferred?: Omit<StageChecks, 'completeness'> } {
  const { config, supplier } = ctx;
  const cs = config.checks;
  const st = config.stages;

  // Completeness: mandatory-field matrix plus duplicate / master checks.
  let completeness: CheckResult[] = [
    ...completenessChecks(inv, supplier.type, config.mandatory).map((c) => offIfDisabled(c, cs['c-mandatory'].enabled, st.completeness)),
    ...COMPLETENESS_EXTRAS.map((b) => offIfDisabled(judge(inv, b, ctx), cs[b.id as EngineCheckId].enabled, st.completeness)),
  ];
  if (inv.completenessOverride) {
    completeness = completeness.map((c) => (c.result === 'fail' ? { ...c, result: 'review', reason: `Overridden by analyst: ${inv.completenessOverride}` } : c));
  }

  const later = {} as Omit<StageChecks, 'completeness'>;
  for (const stage of LATER_STAGES) {
    later[stage] = LATER_DEFAULTS[stage].map((b) => offIfDisabled(judge(inv, b, ctx), cs[b.id as EngineCheckId].enabled, st[stage]));
  }

  // Gating: a completeness failure pauses the other stages unless it is configured as highlight only.
  const blocks = completeness.some((c) => c.result === 'fail' && responseFor(c, inv.amount, config) !== 'highlight');
  if (blocks) {
    return {
      checks: { completeness, contract: notRunStage(later.contract), threeWay: notRunStage(later.threeWay), pattern: notRunStage(later.pattern) },
      deferred: later,
    };
  }
  return { checks: { completeness, ...later } };
}

export interface Decision {
  kind: 'pass' | ResponseKind;
  check?: CheckResult;
  stage?: CheckStage;
  /** Set when an approval limit, not a failed check, decided the route. */
  limit?: 'manager' | 'touchless';
}

/** What should happen to the invoice: the highest-priority configured response among its findings. */
export function decide(inv: Invoice, checks: StageChecks, config: EngineConfig): Decision {
  let best: Decision = { kind: 'pass' };
  for (const stage of CHECK_STAGES) {
    for (const c of checks[stage]) {
      if (c.result !== 'fail' && c.result !== 'review') continue;
      const kind = responseFor(c, inv.amount, config);
      if (kind === 'highlight') continue;
      if (best.kind === 'pass' || PRIORITY[kind] > PRIORITY[best.kind as ResponseKind]) best = { kind, check: c, stage };
    }
  }
  if (best.kind === 'pass') {
    if (inv.amount > config.thresholds.managerApprovalAbove) return { kind: 'escalate', limit: 'manager' };
    if (inv.amount > config.thresholds.touchlessLimit) return { kind: 'review', limit: 'touchless' };
  }
  return best;
}

// ---------------------------------------------------------------- Suggested action and placement

const firstSentence = (s: string) => s.split(/(?<=\.)\s/)[0];
const SIGN_OFF = ['Kind regards,', `Accounts Payable, ${BUYER.name}`];
const PASS_SUGGEST: SuggestedAction = { action: 'approve', rationale: 'All four checks passed. Safe to release to the Payables queue.' };

/** The suggested-action card follows the configured response. Seeded drafts are kept when they fit. */
export function suggestFor(inv: Invoice, decision: Decision, supplier: Supplier): SuggestedAction {
  const base = inv.baseSuggestion ?? inv.suggestedAction;
  const c = decision.check;
  switch (decision.kind) {
    case 'pass':
      return base.action === 'approve' ? base : PASS_SUGGEST;
    case 'escalate':
      if (decision.limit === 'manager') {
        return { action: 'escalate', rationale: `All checks passed, but the amount is above the manager approval limit. Send it to the manager for approval.` };
      }
      return base.action === 'escalate' ? base : { action: 'escalate', rationale: `${c!.label}: ${firstSentence(c!.reason)} Escalate to the manager.` };
    case 'draft_email':
      if (base.action === 'send_back' && base.draft) return base;
      return {
        action: 'send_back',
        rationale: `${c!.label}: ${firstSentence(c!.reason)} Ask the supplier to correct and reissue the invoice.`,
        draft: {
          kind: decision.stage === 'threeWay' ? 'quantity_dispute' : decision.stage === 'contract' ? 'credit_note' : 'email',
          to: `billing@${supplier.emailDomain}`,
          subject: `Invoice ${inv.invoiceNo}: ${c!.label.toLowerCase()}`,
          body: [
            `Dear ${supplier.name} team,`,
            `We received invoice ${inv.invoiceNo} (${inv.currency} ${inv.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}). Our checks found an issue: ${c!.reason}`,
            'Please send a corrected invoice, or reply with the supporting documents so we can complete our checks.',
            ...SIGN_OFF,
          ],
        },
      };
    case 'ask_info':
      return {
        action: 'ask_info',
        rationale: `${c!.label}: ${firstSentence(c!.reason)} Ask the internal owner to confirm before deciding.`,
        draft: {
          kind: 'internal_request', to: BUYER.procurementEmail, subject: `Please confirm: invoice ${inv.invoiceNo} (${supplier.name})`,
          body: [
            'Hello team,',
            `Invoice ${inv.invoiceNo} from ${supplier.name} raised a question: ${c!.reason}`,
            'Could you confirm whether this is expected? The invoice is on hold until we hear back.',
            'Thanks,', `Accounts Payable, ${BUYER.name}`,
          ],
        },
      };
    case 'review':
      if (decision.limit === 'touchless') {
        return { action: 'approve', rationale: 'All checks passed, but the amount is above the touchless limit, so a person has to approve it.' };
      }
      return base;
    default:
      return base;
  }
}

export const HOLD_REASON_BY_STAGE: Record<CheckStage, HoldReason> = {
  completeness: 'Awaiting supplier response',
  contract: 'Awaiting supplier response',
  threeWay: 'Awaiting internal clarification',
  pattern: 'Awaiting internal clarification',
};

/**
 * Where an agent-placed open invoice should be after a settings change. null = stay.
 * Nothing moves to the Payables queue on a settings change, so changes stay reversible.
 */
export function targetPlacement(inv: Invoice, decision: Decision): InvoiceStatus | null {
  if (inv.placedBy === 'person') return null;
  switch (decision.kind) {
    case 'escalate': return 'escalated';
    case 'hold': return 'on_hold';
    case 'pass': return inv.status === 'needs_action' ? null : 'needs_action';
    default: return 'needs_action';
  }
}

/** Where a new invoice goes at the end of intake. */
export function intakePlacement(decision: Decision): InvoiceStatus {
  switch (decision.kind) {
    case 'pass': return 'payables_queue';
    case 'escalate': return 'escalated';
    case 'hold': return 'on_hold';
    default: return 'needs_action';
  }
}

/** Agent role that owns a decision (for holds, cases and audit events). */
export const deciderRole = (d: Decision) => (d.stage ? AGENT_ROLE[d.stage] : 'Intake agent');

// ---------------------------------------------------------------- Simulation (impact preview)

export interface EngineInput {
  invoices: Invoice[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  contracts: Contract[];
}
const OPEN: InvoiceStatus[] = ['needs_action', 'on_hold', 'escalated'];

export function contextFor(input: EngineInput, inv: Invoice, config: EngineConfig): EvalContext | undefined {
  const supplier = input.suppliers.find((s) => s.id === inv.supplierId);
  if (!supplier) return undefined;
  const po = input.purchaseOrders.find((p) => p.id === inv.poId);
  const contract = input.contracts.find((c) => c.id === (po?.contractId ?? inv.contractId));
  return { supplier, po, contract, config };
}

/** Open invoices that would change queue under a config. Powers the "N open invoices would change status" lines. */
export function simulatePlacement(input: EngineInput, config: EngineConfig): string[] {
  const moved: string[] = [];
  for (const inv of input.invoices) {
    if (!OPEN.includes(inv.status) || inv.historical) continue;
    const ctx = contextFor(input, inv, config);
    if (!ctx) continue;
    const { checks } = evaluateChecks(inv, ctx);
    const target = targetPlacement(inv, decide(inv, checks, config));
    if (target && target !== inv.status) moved.push(inv.id);
  }
  return moved;
}

export const sameOutcome = (a: CheckOutcome, b: CheckOutcome) => a === b;
