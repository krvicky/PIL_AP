import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getSeed, type SeedData } from '../data';
import { AGENT_ROLE, INTAKE_AGENT, isOpen, queueOf, SYSTEM } from '../data/agents';
import { channelDetail, extractionDetail, stageDocs, stageResultDetail } from '../data/audit';
import {
  buildLaterChecks, CHECK_STAGES, completenessChecks, COMPLETENESS_FIELDS, LATER_STAGES, notRunStage,
  stageLabel, stageOutcome,
} from '../data/checks';
import {
  contextFor, decide, deciderRole, DEFAULT_ENGINE, evaluateChecks, HOLD_REASON_BY_STAGE, intakePlacement, RESPONSE_LABEL,
  suggestFor, targetPlacement, type Decision, type EngineConfig,
} from '../data/engine';
import { appNow } from '../data/clock';
import { INCOMING } from '../data/incoming';
import { buildInvoice } from '../data/invoices';
import { PEOPLE } from '../data/names';
import type {
  ActorType, AuditEvent, Case, CaseDecision, CaseMessage, CorrectableField, DocRef, HoldReason, Invoice, Persona,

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
  approveToPayables: (id: string, comment?: string) => void;
  sendBackToSupplier: (id: string, note: string) => void;
  /** Comment is required. Corrections fill in missing header fields (e.g. voyage number). */
  overrideAndContinue: (id: string, comment: string, corrections?: Partial<Record<CorrectableField, string>>) => void;
  /** Comment is required. */
  putOnHold: (id: string, reason: HoldReason, comment: string, followUp?: string) => void;
  releaseHold: (id: string, comment?: string) => void;
  /** Message to the manager is required. Reuses the invoice's case if it has one. */
  escalate: (id: string, message: string, priority?: Case['priority']) => void;
  /** Free comment from the invoice detail (analyst) or the case view (manager). */
  addComment: (id: string, text: string, role?: 'analyst' | 'manager') => void;
  /** Manager message on a case without deciding. */
  replyToCase: (caseId: string, text: string) => void;
  /** Note is required for reject and request_info. */
  managerDecide: (caseId: string, outcome: CaseDecision, note: string) => void;
  addManualInvoice: (form: ManualUploadForm) => string;
  /** Pull the next waiting invoice from a source. Returns its id, or null if nothing is waiting. */
  syncSource: (connectorId: string) => string | null;
  /** Save Validation engine settings (all changes together). Returns how many open invoices were re-checked. */
  applyEngineConfig: (config: EngineConfig) => number;
  /** Restore the default Validation engine settings. Returns how many open invoices were re-checked. */
  resetEngine: () => number;
  /** Restore the seed data (used by scripts; there is no button for it). */
  resetData: () => void;
}

export type StoreState = SeedData & Actions;

/** Delay between check stages when the agents run checks live (intake, override re-run, rules re-check). */
export const STAGE_MS = 900;

let evSeq = 0;
const ev = (actorType: ActorType, actor: string, action: string, invoiceId: string | undefined,
  extra: Partial<Pick<AuditEvent, 'detail' | 'comment' | 'docs' | 'fromQueue' | 'toQueue'>> = {}): AuditEvent => ({
  id: `EV-rt-${Date.now()}-${String(evSeq++).padStart(5, '0')}`, at: appNow(), actorType, actor, action, invoiceId, ...extra,
});
const clean = (t?: string) => (t && t.trim() ? t.trim() : undefined);

export const useStore = create<StoreState>()(
  persist(
    (set, get) => {
      const analyst = USERS.analyst.name;
      const manager = USERS.manager.name;

      /**
       * Patch an invoice and append its audit events. If the status changes, a system queue-move
       * event is added and `statusSince` is reset, so every action records its queue moves.
       */
      const patchInvoice = (id: string, fn: (inv: Invoice) => Partial<Invoice>, events: AuditEvent[] = []) =>
        set((s) => {
          const out: AuditEvent[] = [...events];
          const invoices = s.invoices.map((inv) => {
            if (inv.id !== id) return inv;
            const next = { ...inv, ...fn(inv) };
            if (next.status !== inv.status) {
              const from = queueOf(inv.status);
              const to = queueOf(next.status);
              out.push(ev('system', SYSTEM, `Moved from ${from} to ${to}`, id, { fromQueue: from, toQueue: to }));
              next.statusSince = appNow();
            }
            return next;
          });
          return { invoices, auditEvents: [...out.reverse(), ...s.auditEvents] };
        });
      const withComment = (inv: Invoice, by: string, text?: string) =>
        text ? [...inv.comments, { at: appNow(), by, text }] : inv.comments;

      /** A person moves an invoice to the Payables queue. */
      const clearBy = (role: 'analyst' | 'manager') => ({
        status: 'payables_queue' as const, clearedBy: role, clearedByName: role === 'analyst' ? analyst : manager,
        clearedAt: appNow(), closedAt: appNow(), verdict: undefined, placedBy: 'person' as const,
      });

      /** Engine context for an invoice with the current settings. */
      const ctxFor = (inv: Invoice) => {
        const s = get();
        return contextFor({ invoices: s.invoices, suppliers: s.suppliers, purchaseOrders: s.purchaseOrders, contracts: s.contracts }, inv, s.engine);
      };

      /** Open (or reuse) the manager case for an invoice the agents escalate. */
      const ensureAgentCase = (inv: Invoice, d: Decision) => {
        const s = get();
        const existing = s.cases.find((c) => c.invoiceId === inv.id);
        if (existing) {
          set({ cases: s.cases.map((c) => (c.id === existing.id ? { ...c, decision: undefined } : c)) });
          return existing.id;
        }
        const supplier = s.suppliers.find((x) => x.id === inv.supplierId);
        const next = Math.max(300, ...s.cases.map((c) => Number(c.id.slice(5))).filter((n) => n < 500)) + 1;
        const findings = CHECK_STAGES.flatMap((st) => inv.checks[st].filter((c) => (c.result === 'fail' || c.result === 'review') && !c.highlightOnly).map((c) => ({ st, c })));
        const kase: Case = {
          id: `CASE-${next}`,
          invoiceId: inv.id,
          category: d.limit === 'manager' ? 'Manager approval' : d.stage ? stageLabel[d.stage] : 'Agent escalation',
          headline: d.limit === 'manager' ? 'Above the manager approval limit' : d.check?.reason ?? 'Escalated by the agents.',
          escalatedBy: deciderRole(d),
          escalatedAt: appNow(),
          priority: 'normal',
          thread: [],
          narrative: [
            `${supplier?.name ?? 'Supplier'} invoice ${inv.invoiceNo}${inv.vessel ? ` for ${inv.vessel} (${inv.voyage || 'voyage missing'})` : ''} at ${inv.port}, ${inv.currency} ${inv.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}.`,
            ...findings.map(({ st, c }) => `${stageLabel[st]}: ${c.reason}`),
          ],
          similarCases: [],
          recommendation: { action: 'request_info', rationale: inv.suggestedAction.rationale },
        };
        set({ cases: [kase, ...s.cases] });
        return kase.id;
      };

      /** Fields that put an invoice where the engine decided, with the hold or case it needs. */
      const placementPatch = (inv: Invoice, target: Invoice['status'], d: Decision): Partial<Invoice> => {
        const patch: Partial<Invoice> = { status: target, placedBy: 'agents' };
        if (target === 'on_hold') {
          patch.hold = {
            reason: HOLD_REASON_BY_STAGE[d.stage ?? 'completeness'] as HoldReason,
            comment: d.check ? `${d.check.label}: ${d.check.reason}` : 'Held by the agents.',
            since: appNow(), by: deciderRole(d),
          };
        } else if (inv.status === 'on_hold') {
          patch.hold = undefined;
        }
        if (target === 'payables_queue') Object.assign(patch, { clearedBy: 'agents', clearedByName: 'Agents', clearedAt: appNow() });
        if (target === 'escalated') ensureAgentCase({ ...inv, ...patch } as Invoice, d);
        return patch;
      };

      const stageStarted = (id: string, stage: keyof typeof AGENT_ROLE) =>
        ev('agent', AGENT_ROLE[stage], `${stageLabel[stage]} started`, id);
      const stageFinished = (inv: Invoice, stage: keyof typeof AGENT_ROLE) =>
        ev('agent', AGENT_ROLE[stage], `${stageLabel[stage]} finished`, inv.id, { detail: stageResultDetail(inv, stage), docs: stageDocs(inv, stage) });

      /** Arrival events for a new invoice: received, entered With agents, fields extracted. */
      const arrival = (inv: Invoice, receivedBy: { type: ActorType; name: string; comment?: string }) => [
        ev(receivedBy.type, receivedBy.name, `Received via ${inv.source === 'Manual' ? 'manual upload' : inv.source}`, inv.id,
          { detail: channelDetail(inv, get().suppliers.find((x) => x.id === inv.supplierId)), comment: receivedBy.comment }),
        ev('system', SYSTEM, 'Entered With agents', inv.id, { toQueue: 'With agents' }),
        ev('agent', INTAKE_AGENT, 'Extracted invoice fields', inv.id, { detail: extractionDetail(inv, true) }),
      ];

      /**
       * Agents run the four checks live: one stage every STAGE_MS. The stepper reads `intakeStep`.
       * Ends in the Payables queue (all pass) or the analyst queue.
       */
      const runIntake = (id: string) => {
        CHECK_STAGES.forEach((stage, idx) => {
          setTimeout(() => {
            const current = get().invoices.find((i) => i.id === id);
            if (!current || current.status !== 'processing' || current.intakeStep !== idx) return; // reset or changed
            const last = idx === CHECK_STAGES.length - 1;
            const events = stageOutcome(current.checks[stage]) === 'not_run'
              ? []
              : [stageStarted(id, stage), stageFinished(current, stage)];
            if (!last) {
              patchInvoice(id, () => ({ intakeStep: idx + 1 }), events);
              return;
            }
            // Route by the Validation engine: pass → Payables queue; otherwise the configured response.
            const s = get();
            const d = decide(current, current.checks, s.engine);
            const target = intakePlacement(d);
            const ctx = ctxFor(current);
            const suggestion = ctx ? suggestFor(current, d, ctx.supplier) : current.suggestedAction;
            if (d.kind !== 'pass') {
              events.push(ev('agent', deciderRole(d), 'Drafted suggested action', id, {
                detail: `${d.limit ? (d.limit === 'manager' ? 'Above the manager approval limit' : 'Above the touchless limit') : `Configured response: ${RESPONSE_LABEL[d.kind].toLowerCase()}`}. ${suggestion.rationale}`,
              }));
            }
            patchInvoice(id, (inv) => ({ intakeStep: idx + 1, suggestedAction: suggestion, ...placementPatch(inv, target, d) }), events);
          }, STAGE_MS * (idx + 1));
        });
      };

      /** Reveal the checks paused behind a completeness failure, one stage at a time. */
      const runDeferred = (id: string, onLast?: (inv: Invoice) => Partial<Invoice>) => {
        LATER_STAGES.forEach((stage, idx) => {
          setTimeout(() => {
            const current = get().invoices.find((i) => i.id === id);
            const deferred = current?.deferredChecks;
            if (!current || !deferred || current.checks.completeness.some((c) => c.result === 'fail')) return; // changed meanwhile
            const last = idx === LATER_STAGES.length - 1;
            const checks = { ...current.checks, [stage]: deferred[stage] };
            const updated = { ...current, checks };
            patchInvoice(id, () => ({
              checks,
              ...(last ? { deferredChecks: undefined, ...(onLast?.(updated) ?? {}) } : {}),
            }), [stageStarted(id, stage), stageFinished(updated, stage)]);
          }, STAGE_MS * (idx + 1));
        });
      };

      /**
       * Re-judge every open invoice (Needs action, On hold, Escalated) with the current Validation engine settings.
       * Checks, suggested actions and notes update for all of them; only invoices placed by agents change queue.
       * Nothing moves to the Payables queue here, so every settings change can be reversed.
       */
      const reEvaluateOpen = () => {
        const s = get();
        const targets = s.invoices.filter((i) => isOpen(i.status) && !i.historical);
        const toRun: string[] = [];
        for (const inv of targets) {
          const ctx = ctxFor(inv);
          if (!ctx) continue;
          const { checks, deferred } = evaluateChecks(inv, ctx);
          const d = decide(inv, checks, s.engine);
          const suggestion = suggestFor(inv, d, ctx.supplier);
          let nextChecks = checks;
          let nextDeferred = deferred;
          if (inv.deferredChecks && !deferred) {
            // Completeness no longer blocks: show the other stages being run one by one.
            nextDeferred = { contract: checks.contract, threeWay: checks.threeWay, pattern: checks.pattern };
            nextChecks = { ...checks, contract: notRunStage(checks.contract), threeWay: notRunStage(checks.threeWay), pattern: notRunStage(checks.pattern) };
            toRun.push(inv.id);
          }
          const events = [ev('agent', AGENT_ROLE.completeness, 'Re-checked after a Validation engine change', inv.id, {
            detail: d.kind === 'pass' ? 'No blocking findings.' : `${d.check ? d.check.label : 'Approval limit'}: configured response is ${RESPONSE_LABEL[d.kind].toLowerCase()}.`,
          })];
          const target = targetPlacement(inv, d);
          const updated = { ...inv, checks: nextChecks };
          patchInvoice(inv.id, () => ({
            checks: nextChecks, deferredChecks: nextDeferred, suggestedAction: suggestion,
            ...(target && target !== inv.status ? placementPatch(updated, target, d) : {}),
          }), target && target !== inv.status
            ? [...events, ev('agent', deciderRole(d), `Validation engine change: ${d.check?.label ?? 'approval limit'} → ${d.kind === 'pass' ? 'no blocking findings' : RESPONSE_LABEL[d.kind].toLowerCase()}`, inv.id)]
            : events);
        }
        toRun.forEach((id) => runDeferred(id));
        return targets.length;
      };

      /** Append a message to a case thread. */
      const message = (role: CaseMessage['role'], text: string): CaseMessage => ({
        id: `MSG-${Date.now()}-${evSeq++}`, at: appNow(), by: role === 'analyst' ? analyst : manager, role, text,
      });

      return {
        ...getSeed(),

        approveToPayables: (id, text) => {
          const inv = get().invoices.find((i) => i.id === id);
          if (!inv || inv.amount > get().engine.thresholds.managerApprovalAbove) return; // needs a manager
          patchInvoice(id, (i) => ({ ...clearBy('analyst'), comments: withComment(i, analyst, clean(text)) }),
            [ev('human', analyst, 'Approved to Payables queue', id, { comment: clean(text) })]);
        },

        sendBackToSupplier: (id, note) =>
          patchInvoice(id, (i) => ({ status: 'sent_back', placedBy: 'person', closedAt: appNow(), verdict: undefined, comments: withComment(i, analyst, clean(note)) }),
            [ev('human', analyst, 'Sent back to the supplier', id, { comment: clean(note) })]),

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
          patched.completenessOverride = text.trim();
          patched.placedBy = 'person';
          const completeness = completenessChecks(patched, supplier.type, s.engine.mandatory).map((c) => {
            const field = entered.find(([k]) => `c-${k}` === c.id);
            if (field) return { ...c, reason: `Entered by ${analyst}: ${field[1].trim()}. Comment: ${text.trim()}` };
            if (c.result === 'fail') return { ...c, result: 'review' as const, reason: `Overridden by ${analyst}: ${text.trim()}` };
            return c;
          });
          const human = ev('human', analyst, 'Override and continue', id, {
            detail: enteredText ? `Entered ${enteredText}.` : undefined, comment: text.trim(),
          });

          if (!inv.deferredChecks) {
            patchInvoice(id, (i) => ({
              ...patched, checks: { ...i.checks, completeness }, ...clearBy('analyst'), comments: withComment(i, analyst, `Override: ${text.trim()}`),
            }), [human]);
            return;
          }
          // Completeness was blocking: the agents now run stages 2–4, one after another.
          patchInvoice(id, (i) => ({
            ...patched, checks: { ...i.checks, completeness }, status: 'processing', verdict: undefined,
            comments: withComment(i, analyst, `Override: ${text.trim()}`),
          }), [human]);
          runDeferred(id, (updated) => (LATER_STAGES.every((st) => stageOutcome(updated.checks[st]) === 'pass')
            ? clearBy('analyst')
            : { status: 'needs_action' }));
        },

        putOnHold: (id, reason, text, followUp) => {
          if (!text.trim()) return;
          const hold = { reason, comment: text.trim(), since: appNow(), followUp: followUp || undefined, by: analyst };
          patchInvoice(id, (i) => ({ status: 'on_hold', placedBy: 'person', hold, comments: withComment(i, analyst, text.trim()) }),
            [ev('human', analyst, 'Put on hold', id, { detail: `Reason: ${reason}${followUp ? ` · follow up by ${followUp}` : ''}`, comment: text.trim() })]);
        },

        releaseHold: (id, text) =>
          patchInvoice(id, (i) => ({ status: 'needs_action', placedBy: 'person', hold: undefined, comments: withComment(i, analyst, clean(text)) }),
            [ev('human', analyst, 'Released hold', id, { comment: clean(text) })]),

        escalate: (id, text, priority = 'normal') => {
          if (!text.trim()) return; // message to the manager is required
          const s = get();
          const inv = s.invoices.find((i) => i.id === id);
          if (!inv) return;
          const msg = message('analyst', text.trim());
          const existing = s.cases.find((c) => c.invoiceId === id);
          let caseId: string;
          let cases: Case[];
          if (existing) {
            // The thread continues on the same case.
            caseId = existing.id;
            cases = s.cases.map((c) => (c.id === existing.id ? { ...c, priority, decision: undefined, thread: [...c.thread, msg] } : c));
          } else {
            const supplier = s.suppliers.find((x) => x.id === inv.supplierId);
            const findings = CHECK_STAGES.flatMap((st) =>
              inv.checks[st].filter((c) => c.result === 'fail' || c.result === 'review').map((c) => ({ stage: st, ...c })));
            const first = findings[0];
            const sameSupplierPast = s.invoices.filter((i) => i.supplierId === inv.supplierId && i.id !== inv.id && i.status === 'payables_queue');
            caseId = `CASE-${300 + s.cases.length + 1}`;
            const newCase: Case = {
              id: caseId,
              invoiceId: id,
              category: first ? stageLabel[first.stage] : 'Analyst query',
              headline: first ? first.reason : text.trim(),
              escalatedBy: `${analyst} (AP Analyst)`,
              escalatedAt: appNow(),
              priority,
              thread: [msg],
              narrative: [
                `${supplier?.name ?? 'Supplier'} invoice ${inv.invoiceNo}${inv.vessel ? ` for ${inv.vessel} (${inv.voyage || 'voyage missing'})` : ''} at ${inv.port}.`,
                ...findings.map((f) => `${stageLabel[f.stage]}: ${f.reason}`),
              ],
              similarCases: sameSupplierPast.slice(0, 1).map((p) => ({
                id: `SC-${p.id}`, scope: 'same' as const, supplierName: supplier?.name ?? '',
                invoiceNo: p.invoiceNo, summary: 'Earlier invoice from the same supplier.', resolution: 'Approved and paid.', resolvedOn: p.invoiceDate,
              })),
              recommendation: {
                action: inv.suggestedAction.action === 'approve' ? 'approve' : 'request_info',
                rationale: inv.suggestedAction.rationale,
              },
            };
            cases = [newCase, ...s.cases];
          }
          set({ cases });
          patchInvoice(id, (i) => ({ status: 'escalated', placedBy: 'person', verdict: undefined, comments: withComment(i, analyst, text.trim()) }),
            [ev('human', analyst, `Escalated to the manager (${caseId})`, id, { detail: `Priority: ${priority}`, comment: text.trim() })]);
        },

        addComment: (id, text, role = 'analyst') => {
          if (!text.trim()) return;
          const by = role === 'analyst' ? analyst : manager;
          patchInvoice(id, (i) => ({ comments: withComment(i, by, text.trim()) }), [ev('human', by, 'Comment', id, { comment: text.trim() })]);
        },

        replyToCase: (caseId, text) => {
          const c = get().cases.find((x) => x.id === caseId);
          if (!c || !text.trim()) return;
          set((s) => ({ cases: s.cases.map((x) => (x.id === caseId ? { ...x, thread: [...x.thread, message('manager', text.trim())] } : x)) }));
          patchInvoice(c.invoiceId, (i) => ({ comments: withComment(i, manager, text.trim()) }),
            [ev('human', manager, `Replied on ${caseId}`, c.invoiceId, { comment: text.trim() })]);
        },

        managerDecide: (caseId, outcome, note) => {
          const c = get().cases.find((x) => x.id === caseId);
          if (!c) return;
          if ((outcome === 'reject' || outcome === 'request_info') && !note.trim()) return; // a note is required
          const label = { approve: 'Manager approved', reject: 'Manager rejected', request_info: 'Manager requested more information' }[outcome];
          const text = clean(note);
          set((s) => ({
            cases: s.cases.map((x) => (x.id === caseId ? {
              ...x,
              decision: { outcome, note: text ?? '', at: appNow(), by: manager },
              thread: text ? [...x.thread, message('manager', text)] : x.thread,
            } : x)),
          }));
          patchInvoice(c.invoiceId, (i) => {
            const comments = withComment(i, manager, text);
            if (outcome === 'approve') return { ...clearBy('manager'), comments };
            if (outcome === 'reject') return { status: 'rejected', placedBy: 'person', closedAt: appNow(), verdict: undefined, comments };
            return { status: 'needs_action', placedBy: 'person', verdict: undefined, comments };
          }, [ev('human', manager, `${label} (${caseId})`, c.invoiceId, { comment: text })]);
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
            statusSince: now,
            intakeStep: 0,
            receivedAt: now,
            invoiceDate: now.slice(0, 10),
            dueDate: new Date(new Date(now).getTime() + 30 * 86_400_000).toISOString().slice(0, 10),
            amount: form.amount,
            lines: [{ description: 'As per attached invoice', qty: 1, unit: 'lot', unitPrice: form.amount, amount: form.amount }],
            imagePath: `/samples/invoices/${form.invoiceNo}.png`,
            checks: {
              completeness: completenessChecks(header, supplier?.type ?? 'terminal', s.engine.mandatory),
              ...buildLaterChecks(),
            },
            findings: { 'm-qty': { result: 'review', reason: 'Manual upload: no GRN / service confirmation linked yet, so billed quantity cannot be confirmed.' } },
            placedBy: 'agents',
            suggestedAction: { action: 'override', rationale: `Manual upload reason: "${form.reason}". Check the proof, then continue.` },
            manualUpload: { reason: form.reason, proofFileName: form.proofFileName, fileName: form.fileName },
            comments: [],
          };
          const ctx = ctxFor(inv);
          if (ctx) Object.assign(inv, (({ checks, deferred }) => ({ checks, deferredChecks: deferred }))(evaluateChecks(inv, ctx)));
          inv.baseSuggestion = inv.suggestedAction;
          set((st) => ({
            invoices: [inv, ...st.invoices],
            invoiceConnectors: st.invoiceConnectors.map((c) => (c.id === 'manual' ? { ...c, received: c.received + 1, lastSync: now } : c)),
            auditEvents: [...arrival(inv, { type: 'human', name: USERS.admin.name, comment: form.reason }).reverse(), ...st.auditEvents],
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
          const { invoice, grn } = buildInvoice({ ...next, recv: now, status: 'processing' }, { suppliers: s.suppliers, purchaseOrders: s.purchaseOrders, rules: s.engine.mandatory }, 900 + s.invoices.length);
          const inv: Invoice = { ...invoice, intakeStep: 0, statusSince: now, clearedBy: undefined, clearedByName: undefined, clearedAt: undefined, placedBy: 'agents' };
          const ctx = ctxFor(inv);
          if (ctx) { const r = evaluateChecks(inv, ctx); inv.checks = r.checks; inv.deferredChecks = r.deferred; }
          set((st) => ({
            invoices: [inv, ...st.invoices],
            goodsReceipts: grn ? [grn, ...st.goodsReceipts] : st.goodsReceipts,
            incomingCursor: { ...st.incomingCursor, [connectorId]: cursor + 1 },
            invoiceConnectors: st.invoiceConnectors.map((c) => (c.id === connectorId ? { ...c, received: c.received + 1, lastSync: now } : c)),
            auditEvents: [...arrival(inv, { type: 'system', name: SYSTEM }).reverse(), ...st.auditEvents],
          }));
          runIntake(inv.id);
          return inv.id;
        },

        applyEngineConfig: (config) => {
          set({ engine: structuredClone(config), engineChangedBy: USERS.admin.name, engineChangedAt: appNow() });
          return reEvaluateOpen();
        },

        resetEngine: () => {
          set({ engine: structuredClone(DEFAULT_ENGINE), engineChangedBy: USERS.admin.name, engineChangedAt: appNow() });
          return reEvaluateOpen();
        },

        resetData: () => set({ ...getSeed() }),
      };
    },
    {
      name: 'ipw-state-v6',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

export type { DocRef };
