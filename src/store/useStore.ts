import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getSeed, type SeedData } from '../data';
import {
  buildLaterChecks, CHECK_STAGES, completenessChecks, COMPLETENESS_FIELDS, LATER_STAGES, missingFields, notRunStage,
  stageLabel, stageOutcome,
} from '../data/checks';
import { DEFAULT_RULES, RULE_COLUMNS, type RuleField } from '../data/checkRules';
import { appNow } from '../data/clock';
import { INCOMING } from '../data/incoming';
import { buildInvoice } from '../data/invoices';
import { PEOPLE } from '../data/names';
import type {
  AuditEvent, Case, CaseDecision, CorrectableField, Invoice, InvoiceStatus, Persona, StageChecks, SupplierType,
} from '../types';

export const USERS: Record<Persona, { name: string; role: string }> = {
  analyst: { name: PEOPLE.analyst, role: 'AP Analyst' },
  manager: { name: PEOPLE.manager, role: 'AP Manager' },
  admin: { name: PEOPLE.admin, role: 'Admin' },
};

export interface ManualUploadForm {
  fileName: string;
  reason: string;
  proofFileName: string;
  supplierId: string;
  poId: string;
  invoiceNo: string;
  amount: number;
  vessel: string;
  voyage: string;
}

interface Actions {
  approveToPayables: (id: string) => void;
  sendBackToSupplier: (id: string, note: string) => void;
  /** Comment is required. Corrections fill in missing header fields (e.g. voyage number). */
  overrideAndContinue: (id: string, comment: string, corrections?: Partial<Record<CorrectableField, string>>) => void;
  escalate: (id: string, note: string) => void;
  managerDecide: (caseId: string, outcome: CaseDecision, note: string) => void;
  addManualInvoice: (form: ManualUploadForm) => string;
  /** Pull the next waiting invoice from a source. Returns its id, or null if nothing is waiting. */
  syncSource: (connectorId: string) => string | null;
  /** Change one cell of the check rules matrix. Returns how many open invoices were re-checked. */
  setCheckRule: (type: SupplierType, field: RuleField, required: boolean) => number;
  /** Restore the default check rules. Returns how many open invoices were re-checked. */
  resetCheckRules: () => number;
  /** Restore the seed data (used by scripts; there is no button for it). */
  resetData: () => void;
}

export type StoreState = SeedData & Actions;

/** Delay between check stages when the agents run checks live (intake, or after an override). */
export const STAGE_MS = 900;

let evSeq = 0;
const ev = (actor: string, kind: AuditEvent['kind'], message: string, invoiceId?: string): AuditEvent => ({
  id: `EV-rt-${Date.now()}-${evSeq++}`, at: appNow(), actor, kind, message, invoiceId,
});

export const useStore = create<StoreState>()(
  persist(
    (set, get) => {
      const patchInvoice = (id: string, fn: (inv: Invoice) => Partial<Invoice>, event?: AuditEvent) =>
        set((s) => ({
          invoices: s.invoices.map((inv) => (inv.id === id ? { ...inv, ...fn(inv) } : inv)),
          auditEvents: event ? [event, ...s.auditEvents] : s.auditEvents,
        }));
      const comment = (inv: Invoice, by: string, text?: string) =>
        text ? [...inv.comments, { at: appNow(), by, text }] : inv.comments;
      const analyst = USERS.analyst.name;
      const manager = USERS.manager.name;

      /** A person moves an invoice to the Payables queue. */
      const clearBy = (role: 'analyst' | 'manager') => ({
        status: 'payables_queue' as InvoiceStatus, clearedBy: role, clearedByName: role === 'analyst' ? analyst : manager,
        clearedAt: appNow(), closedAt: appNow(), verdict: undefined,
      });

      /**
       * Agents run the four checks live: one stage every STAGE_MS. The stepper reads `intakeStep`.
       * Ends in the Payables queue (all pass) or the analyst queue.
       */
      const runIntake = (id: string) => {
        CHECK_STAGES.forEach((stage, idx) => {
          setTimeout(() => {
            const current = get().invoices.find((i) => i.id === id);
            if (!current || current.status !== 'processing' || current.intakeStep !== idx) return; // reset or changed
            const outcome = stageOutcome(current.checks[stage]);
            const last = idx === CHECK_STAGES.length - 1;
            const allPass = CHECK_STAGES.every((st) => stageOutcome(current.checks[st]) === 'pass');
            patchInvoice(id, () => ({
              intakeStep: idx + 1,
              ...(last
                ? allPass
                  ? { status: 'payables_queue', clearedBy: 'agents', clearedByName: 'Agents', clearedAt: appNow() }
                  : { status: 'needs_action' }
                : {}),
            }), ev(`Agent: ${stageLabel[stage]}`, 'agent', outcome === 'pass' ? 'Passed.' : outcome === 'not_run' ? 'Paused: waiting for missing information.' : 'Finding raised.', id));
            if (last) {
              set((s) => ({
                auditEvents: [ev('Agent: Routing', 'agent', allPass ? 'Cleared to the Payables queue with no human touch.' : 'Sent to the analyst queue for review.', id), ...s.auditEvents],
              }));
            }
          }, STAGE_MS * (idx + 1));
        });
      };

      /**
       * Re-run the Completeness check on open invoices (Needs action, Escalated) of the given supplier
       * types with the current rules. Status never changes, so a rule change can be reversed.
       * If completeness now passes and stages 2–4 were paused, the agents run them one by one.
       * If it now fails, stages 2–4 are paused again and their results kept in deferredChecks.
       */
      const recheckOpenInvoices = (types: SupplierType[]) => {
        const s = get();
        const typeOf = (supplierId: string) => s.suppliers.find((x) => x.id === supplierId)?.type;
        const targets = new Set(
          s.invoices
            .filter((i) => (i.status === 'needs_action' || i.status === 'escalated') && types.includes(typeOf(i.supplierId)!))
            .map((i) => i.id),
        );
        const toRun: string[] = [];
        const events: AuditEvent[] = [];
        set((st) => ({
          invoices: st.invoices.map((inv) => {
            if (!targets.has(inv.id)) return inv;
            const completeness = completenessChecks(inv, typeOf(inv.supplierId)!, st.checkRules);
            const missing = missingFields(completeness).map((m) => m.label.toLowerCase());
            const fails = completeness.some((c) => c.result === 'fail');
            events.push(ev('Agent: Completeness check', 'agent',
              `Re-checked after a check rules change: ${fails ? `missing ${missing.join(', ') || 'a required field'}` : 'all required fields present'}.`, inv.id));
            const later: Omit<StageChecks, 'completeness'> = inv.deferredChecks
              ?? { contract: inv.checks.contract, threeWay: inv.checks.threeWay, pattern: inv.checks.pattern };
            if (fails) {
              return {
                ...inv,
                checks: { completeness, contract: notRunStage(later.contract), threeWay: notRunStage(later.threeWay), pattern: notRunStage(later.pattern) },
                deferredChecks: later,
              };
            }
            if (inv.deferredChecks) toRun.push(inv.id);
            return { ...inv, checks: { ...inv.checks, completeness } };
          }),
          auditEvents: [...events.reverse(), ...st.auditEvents],
        }));
        // Completeness now passes: the agents run the paused checks, one stage at a time.
        for (const id of toRun) {
          LATER_STAGES.forEach((stage, idx) => {
            setTimeout(() => {
              const current = get().invoices.find((i) => i.id === id);
              const deferred = current?.deferredChecks;
              if (!current || !deferred || current.checks.completeness.some((c) => c.result === 'fail')) return; // re-ticked meanwhile
              const last = idx === LATER_STAGES.length - 1;
              patchInvoice(id, (i) => ({
                checks: { ...i.checks, [stage]: deferred[stage] },
                ...(last ? { deferredChecks: undefined } : {}),
              }), ev(`Agent: ${stageLabel[stage]}`, 'agent', `${stageLabel[stage]}: ${stageOutcome(deferred[stage]) === 'pass' ? 'passed' : 'finding raised'}.`, id));
            }, STAGE_MS * (idx + 1));
          });
        }
        return targets.size;
      };

      return {
        ...getSeed(),

        approveToPayables: (id) =>
          patchInvoice(id, (i) => ({ ...clearBy('analyst'), comments: i.comments }), ev(analyst, 'human', 'Approved to the Payables queue.', id)),

        sendBackToSupplier: (id, note) =>
          patchInvoice(id, (i) => ({ status: 'sent_back', closedAt: appNow(), verdict: undefined, comments: comment(i, analyst, note || undefined) }),
            ev(analyst, 'human', 'Sent back to the supplier.', id)),

        overrideAndContinue: (id, text, corrections = {}) => {
          if (!text.trim()) return; // comment is mandatory
          const s = get();
          const inv = s.invoices.find((i) => i.id === id);
          const supplier = s.suppliers.find((x) => x.id === inv?.supplierId);
          if (!inv || !supplier) return;

          const entered = Object.entries(corrections).filter(([, v]) => v && v.trim()) as [CorrectableField, string][];
          const patched: Invoice = { ...inv };
          for (const [k, v] of entered) patched[k] = v.trim();
          const enteredText = entered
            .map(([k, v]) => `${COMPLETENESS_FIELDS.find((f) => f.field === k)?.label ?? k} ${v.trim()}`)
            .join(', ');

          // Recompute completeness: entered fields pass, anything still blank is overridden.
          const completeness = completenessChecks(patched, supplier.type, s.checkRules).map((c) => {
            const field = entered.find(([k]) => `c-${k}` === c.id);
            if (field) return { ...c, reason: `Entered by ${analyst}: ${field[1].trim()}. Comment: ${text.trim()}` };
            if (c.result === 'fail') return { ...c, result: 'review' as const, reason: `Overridden by ${analyst}: ${text.trim()}` };
            return c;
          });
          const note = `Override: ${text.trim()}${enteredText ? ` (entered ${enteredText})` : ''}`;
          const deferred = inv.deferredChecks;

          if (!deferred) {
            patchInvoice(id, (i) => ({
              ...patched, checks: { ...i.checks, completeness }, ...clearBy('analyst'), comments: comment(i, analyst, note),
            }), ev(analyst, 'human', 'Override and continue.', id));
            return;
          }

          // Completeness was blocking: the agents now run stages 2–4, one after another.
          patchInvoice(id, (i) => ({
            ...patched, checks: { ...i.checks, completeness }, status: 'processing', verdict: undefined,
            comments: comment(i, analyst, note),
          }), ev(analyst, 'human', `Override and continue${enteredText ? `; entered ${enteredText}` : ''}.`, id));

          LATER_STAGES.forEach((stage, idx) => {
            setTimeout(() => {
              const current = get().invoices.find((i) => i.id === id);
              if (!current || current.status !== 'processing') return; // reset or changed meanwhile
              const last = idx === LATER_STAGES.length - 1;
              const checks = { ...current.checks, [stage]: deferred[stage] };
              const allPass = LATER_STAGES.every((st) => stageOutcome(checks[st]) === 'pass');
              patchInvoice(id, () => ({
                checks,
                ...(last ? { deferredChecks: undefined, ...(allPass ? clearBy('analyst') : { status: 'needs_action' as const }) } : {}),
              }), ev(`Agent: ${stageLabel[stage]}`, 'agent', `${stageLabel[stage]}: ${stageOutcome(deferred[stage]) === 'pass' ? 'passed' : 'finding raised'}.`, id));
            }, STAGE_MS * (idx + 1));
          });
        },

        escalate: (id, note) => {
          const s = get();
          const inv = s.invoices.find((i) => i.id === id);
          if (!inv) return;
          const supplier = s.suppliers.find((x) => x.id === inv.supplierId);
          const findings = CHECK_STAGES.flatMap((st) =>
            inv.checks[st].filter((c) => c.result === 'fail' || c.result === 'review').map((c) => ({ stage: st, ...c })),
          );
          const first = findings[0];
          const sameSupplierPast = s.invoices.filter(
            (i) => i.supplierId === inv.supplierId && i.id !== inv.id && i.status === 'payables_queue',
          );
          const newCase: Case = {
            id: `CASE-${300 + s.cases.length + 1}`,
            invoiceId: id,
            category: first ? stageLabel[first.stage] : 'Analyst query',
            headline: first ? first.reason : note || 'Escalated by analyst for review.',
            escalatedBy: `${analyst} (AP Analyst)`,
            escalatedAt: appNow(),
            narrative: [
              `${supplier?.name ?? 'Supplier'} invoice ${inv.invoiceNo}${inv.vessel ? ` for ${inv.vessel} (${inv.voyage || 'voyage missing'})` : ''} at ${inv.port}.`,
              ...findings.map((f) => `${stageLabel[f.stage]}: ${f.reason}`),
              ...(note ? [`Analyst note: ${note}`] : []),
            ],
            similarCases: [
              ...sameSupplierPast.slice(0, 1).map((p) => ({
                id: `SC-${p.id}`, scope: 'same' as const, supplierName: supplier?.name ?? '',
                invoiceNo: p.invoiceNo, summary: 'Earlier invoice from the same supplier.', resolution: 'Approved and paid.',
                resolvedOn: p.invoiceDate,
              })),
            ],
            recommendation: {
              action: inv.suggestedAction.action === 'approve' ? 'approve' : 'request_info',
              rationale: inv.suggestedAction.rationale,
            },
          };
          set((st) => ({
            invoices: st.invoices.map((i) => (i.id === id ? { ...i, status: 'escalated', verdict: undefined, comments: comment(i, analyst, note || undefined) } : i)),
            cases: [newCase, ...st.cases],
            auditEvents: [ev(analyst, 'human', `Escalated to the manager (${newCase.id}).`, id), ...st.auditEvents],
          }));
        },

        managerDecide: (caseId, outcome, note) => {
          const c = get().cases.find((x) => x.id === caseId);
          if (!c) return;
          const label = { approve: 'Approved to the Payables queue', reject: 'Rejected', request_info: 'Requested more information' }[outcome];
          set((s) => ({
            cases: s.cases.map((x) => (x.id === caseId ? { ...x, decision: { outcome, note, at: appNow(), by: manager } } : x)),
            invoices: s.invoices.map((i) => {
              if (i.id !== c.invoiceId) return i;
              const comments = comment(i, manager, note ? `${label}: ${note}` : undefined);
              if (outcome === 'approve') return { ...i, ...clearBy('manager'), comments };
              if (outcome === 'reject') return { ...i, status: 'rejected', closedAt: appNow(), verdict: undefined, comments };
              return { ...i, status: 'needs_action', verdict: undefined, comments };
            }),
            auditEvents: [ev(manager, 'human', `${label} (${caseId}).`, c.invoiceId), ...s.auditEvents],
          }));
        },

        addManualInvoice: (form) => {
          const s = get();
          const id = `inv-${form.invoiceNo.toLowerCase()}-${Date.now()}`;
          const supplier = s.suppliers.find((x) => x.id === form.supplierId);
          const po = s.purchaseOrders.find((p) => p.id === form.poId);
          const now = appNow();
          const header = {
            poId: form.poId, contractId: po?.contractId ?? '', vessel: form.vessel, voyage: form.voyage,
            port: supplier?.port ?? ('Singapore' as const), serviceDate: now.slice(0, 10),
            supplierTaxId: supplier?.taxId ?? '', currency: 'USD',
            bankDetails: supplier?.bankAccount ?? '', serviceConfirmationRef: '',
          };
          const inv: Invoice = {
            ...header,
            id,
            invoiceNo: form.invoiceNo,
            supplierId: form.supplierId,
            grnIds: [],
            source: 'Manual',
            status: 'processing',
            intakeStep: 0,
            receivedAt: now,
            invoiceDate: now.slice(0, 10),
            dueDate: new Date(new Date(now).getTime() + 30 * 86_400_000).toISOString().slice(0, 10),
            amount: form.amount,
            lines: [{ description: 'As per attached invoice', qty: 1, unit: 'lot', unitPrice: form.amount, amount: form.amount }],
            imagePath: `/samples/invoices/${form.invoiceNo}.png`,
            checks: {
              completeness: completenessChecks(header, supplier?.type ?? 'terminal', s.checkRules),
              ...buildLaterChecks({ 'm-grn': ['review', 'Manual upload: no GRN / service confirmation linked yet.'] }),
            },
            suggestedAction: { action: 'override', rationale: `Manual upload reason: "${form.reason}". Check the proof, then continue.` },
            manualUpload: { reason: form.reason, proofFileName: form.proofFileName, fileName: form.fileName },
            comments: [],
          };
          set((st) => ({
            invoices: [inv, ...st.invoices],
            invoiceConnectors: st.invoiceConnectors.map((c) =>
              c.id === 'manual' ? { ...c, received: c.received + 1, lastSync: now } : c,
            ),
            auditEvents: [ev(USERS.admin.name, 'human', `Uploaded manually: ${form.reason}.`, id), ...st.auditEvents],
          }));
          runIntake(id);
          return id;
        },

        syncSource: (connectorId) => {
          const s = get();
          const queue = INCOMING[connectorId] ?? [];
          const cursor = s.incomingCursor[connectorId] ?? 0;
          const next = queue[cursor];
          if (!next) return null;
          const now = appNow();
          const { invoice, grn } = buildInvoice({ ...next, recv: now, status: 'processing' }, { suppliers: s.suppliers, purchaseOrders: s.purchaseOrders, rules: s.checkRules }, 900 + s.invoices.length);
          const inv: Invoice = { ...invoice, intakeStep: 0, clearedBy: undefined, clearedByName: undefined, clearedAt: undefined };
          set((st) => ({
            invoices: [inv, ...st.invoices],
            goodsReceipts: grn ? [grn, ...st.goodsReceipts] : st.goodsReceipts,
            incomingCursor: { ...st.incomingCursor, [connectorId]: cursor + 1 },
            invoiceConnectors: st.invoiceConnectors.map((c) => (c.id === connectorId ? { ...c, received: c.received + 1, lastSync: now } : c)),
            auditEvents: [ev('Agent: Ingest', 'agent', `Received via ${inv.source}; fields extracted.`, inv.id), ...st.auditEvents],
          }));
          runIntake(inv.id);
          return inv.id;
        },

        setCheckRule: (type, field, required) => {
          set((st) => ({
            checkRules: { ...st.checkRules, [type]: { ...st.checkRules[type], [field]: required } },
            rulesChangedBy: USERS.admin.name,
            rulesChangedAt: appNow(),
          }));
          return recheckOpenInvoices([type]);
        },

        resetCheckRules: () => {
          set({ checkRules: structuredClone(DEFAULT_RULES), rulesChangedBy: USERS.admin.name, rulesChangedAt: appNow() });
          return recheckOpenInvoices(RULE_COLUMNS.map((c) => c.type));
        },

        resetData: () => set({ ...getSeed() }),
      };
    },
    {
      name: 'ipw-state-v4',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
