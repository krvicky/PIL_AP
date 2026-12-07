import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getSeed, type SeedData } from '../data';
import {
  buildLaterChecks, CHECK_STAGES, completenessChecks, COMPLETENESS_FIELDS, LATER_STAGES, stageLabel, stageOutcome,
} from '../data/checks';
import { PEOPLE } from '../data/names';
import type {
  AuditEvent, Case, CaseDecision, CorrectableField, Invoice, InvoiceStatus, Persona, PipelineItem, PipelineStage,
} from '../types';

export const USERS: Record<Persona, { name: string; role: string }> = {
  analyst: { name: PEOPLE.analyst, role: 'AP Analyst' },
  manager: { name: PEOPLE.manager, role: 'AP Manager' },
  admin: { name: PEOPLE.admin, role: 'Admin' },
};

export const PIPELINE_STAGES: PipelineStage[] = ['ingest', 'completeness', 'contract', 'threeWay', 'pattern'];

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

interface PipelineState {
  items: PipelineItem[];
  feed: AuditEvent[];
  passed: number;
  flagged: number;
  seq: number;
}

interface Actions {
  approveToPayment: (id: string) => void;
  sendBackToSupplier: (id: string, note: string) => void;
  /** Comment is required. Corrections fill in missing header fields (e.g. voyage number). */
  overrideAndContinue: (id: string, comment: string, corrections?: Partial<Record<CorrectableField, string>>) => void;
  escalate: (id: string, note: string) => void;
  managerDecide: (caseId: string, outcome: CaseDecision, note: string) => void;
  addManualInvoice: (form: ManualUploadForm) => string;
  tickPipeline: () => void;
  resetDemo: () => void;
}

export type StoreState = SeedData & { pipeline: PipelineState } & Actions;

const nowIso = () => new Date().toISOString();
let evSeq = 0;
const ev = (actor: string, kind: AuditEvent['kind'], message: string, invoiceId?: string): AuditEvent => ({
  id: `EV-${Date.now()}-${evSeq++}`, at: nowIso(), actor, kind, message, invoiceId,
});

/** Delay between stages when the agents re-run checks after an override. */
export const RERUN_STAGE_MS = 1200;

const initialPipeline = (): PipelineState => ({ items: [], feed: [], passed: 0, flagged: 0, seq: 1 });

// Simulated incoming invoices for the "Agents at work" screen. They never touch the seeded invoices.
const SIM_SUPPLIERS = [
  ['LGT', 'Lion Gate Container Terminal'], ['KBT', 'Klang Bay Terminals Sdn Bhd'],
  ['GCS', 'Gulf Crescent Shipping Agency'], ['SMF', 'Straits Marine Fuels Pte Ltd'],
  ['CHL', 'Coastline Haulage Ltd'], ['YSD', 'Yellow Sea Container Depot'],
  ['MFL', 'Malacca Feeder Lines'], ['KPS', 'Kilindini Port Services'],
] as const;

const AGENT_NAME: Record<PipelineStage, string> = {
  ingest: 'Agent: Ingest',
  completeness: 'Agent: Completeness',
  contract: 'Agent: Contract',
  threeWay: 'Agent: 3-way match',
  pattern: 'Agent: Pattern watch',
};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => {
      const patchInvoice = (id: string, fn: (inv: Invoice) => Partial<Invoice>, event: AuditEvent) =>
        set((s) => ({
          invoices: s.invoices.map((inv) => (inv.id === id ? { ...inv, ...fn(inv) } : inv)),
          auditEvents: [event, ...s.auditEvents],
        }));
      const setStatus = (id: string, status: InvoiceStatus, actor: string, message: string, comment?: string) =>
        patchInvoice(
          id,
          (inv) => ({
            status,
            comments: comment ? [...inv.comments, { at: nowIso(), by: actor, text: comment }] : inv.comments,
          }),
          ev(actor, 'human', message, id),
        );
      const analyst = USERS.analyst.name;
      const manager = USERS.manager.name;

      return {
        ...getSeed(),
        pipeline: initialPipeline(),

        approveToPayment: (id) => {
          setStatus(id, 'payment_queue', analyst, 'Approved to payment queue.');
          patchInvoice(id, () => ({ clearedBy: 'analyst' }), ev(analyst, 'human', 'Cleared by analyst.', id));
        },

        sendBackToSupplier: (id, note) =>
          setStatus(id, 'sent_back', analyst, 'Sent back to supplier.', note || undefined),

        overrideAndContinue: (id, comment, corrections = {}) => {
          if (!comment.trim()) return; // comment is mandatory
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
          const completeness = completenessChecks(patched, supplier.type).map((c) => {
            const field = entered.find(([k]) => `c-${k}` === c.id);
            if (field) return { ...c, reason: `Entered by ${analyst}: ${field[1].trim()}. Comment: ${comment.trim()}` };
            if (c.result === 'fail') return { ...c, result: 'review' as const, reason: `Overridden by ${analyst}: ${comment.trim()}` };
            return c;
          });
          const note = `Override: ${comment.trim()}${enteredText ? ` (entered ${enteredText})` : ''}`;
          const deferred = inv.deferredChecks;

          if (!deferred) {
            patchInvoice(id, (i) => ({
              ...patched, checks: { ...i.checks, completeness }, status: 'payment_queue', clearedBy: 'analyst',
              comments: [...i.comments, { at: nowIso(), by: analyst, text: note }],
            }), ev(analyst, 'human', 'Override and continue.', id));
            return;
          }

          // Completeness was blocking: the agents now run stages 2–4, one after another.
          patchInvoice(id, (i) => ({
            ...patched, checks: { ...i.checks, completeness }, status: 'processing',
            comments: [...i.comments, { at: nowIso(), by: analyst, text: note }],
          }), ev(analyst, 'human', `Override and continue${enteredText ? `; entered ${enteredText}` : ''}.`, id));

          LATER_STAGES.forEach((stage, idx) => {
            setTimeout(() => {
              const current = get().invoices.find((i) => i.id === id);
              if (!current || current.status !== 'processing') return; // reset or changed meanwhile
              const last = idx === LATER_STAGES.length - 1;
              const checks = { ...current.checks, [stage]: deferred[stage] };
              const allPass = CHECK_STAGES.every((st) => stageOutcome(checks[st]) === 'pass' || (st === 'completeness'));
              patchInvoice(id, () => ({
                checks,
                ...(last ? {
                  deferredChecks: undefined,
                  status: allPass ? 'payment_queue' : 'needs_action',
                  clearedBy: allPass ? 'analyst' : undefined,
                } : {}),
              }), ev(`Agent: ${stageLabel[stage]}`, 'agent', `${stageLabel[stage]}: ${stageOutcome(deferred[stage]) === 'pass' ? 'passed' : 'needs review'}.`, id));
            }, RERUN_STAGE_MS * (idx + 1));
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
            (i) => i.supplierId === inv.supplierId && i.id !== inv.id && i.status === 'payment_queue',
          );
          const newCase: Case = {
            id: `CASE-${300 + s.cases.length + 1}`,
            invoiceId: id,
            category: first ? stageLabel[first.stage] : 'Analyst query',
            headline: first ? first.reason : note || 'Escalated by analyst for review.',
            escalatedBy: `${analyst} (AP Analyst)`,
            escalatedAt: nowIso(),
            narrative: [
              `${supplier?.name ?? 'Supplier'} invoice ${inv.invoiceNo} for ${inv.vessel} (${inv.voyage}) at ${inv.port}.`,
              ...findings.map((f) => `${stageLabel[f.stage]}: ${f.reason}`),
              ...(note ? [`Analyst note: ${note}`] : []),
            ],
            similarCases: [
              ...sameSupplierPast.slice(0, 1).map((p) => ({
                id: `SC-${p.id}`, scope: 'same' as const, supplierName: supplier?.name ?? '',
                invoiceNo: p.invoiceNo, summary: 'Earlier invoice from the same supplier.', resolution: 'Approved and paid.',
                resolvedOn: p.invoiceDate,
              })),
              {
                id: `SC-generic-${id}`, scope: 'other', supplierName: 'Malacca Feeder Lines', invoiceNo: 'MFL-26-0904',
                summary: 'Similar finding on a feeder invoice.', resolution: 'Approved with a credit note.', resolvedOn: '2026-09-14',
              },
            ],
            recommendation: {
              action: inv.suggestedAction.action === 'approve' ? 'approve' : 'request_info',
              rationale: inv.suggestedAction.rationale,
            },
          };
          set((st) => ({
            invoices: st.invoices.map((i) =>
              i.id === id
                ? { ...i, status: 'escalated', comments: note ? [...i.comments, { at: nowIso(), by: analyst, text: note }] : i.comments }
                : i,
            ),
            cases: [newCase, ...st.cases],
            auditEvents: [ev(analyst, 'human', `Escalated to manager (${newCase.id}).`, id), ...st.auditEvents],
          }));
        },

        managerDecide: (caseId, outcome, note) => {
          const c = get().cases.find((x) => x.id === caseId);
          if (!c) return;
          const status: InvoiceStatus =
            outcome === 'approve' ? 'payment_queue' : outcome === 'reject' ? 'rejected' : 'needs_action';
          const label = { approve: 'Approved', reject: 'Rejected', request_info: 'Requested more info' }[outcome];
          set((s) => ({
            cases: s.cases.map((x) =>
              x.id === caseId ? { ...x, decision: { outcome, note, at: nowIso(), by: manager } } : x,
            ),
            invoices: s.invoices.map((i) =>
              i.id === c.invoiceId
                ? { ...i, status, clearedBy: outcome === 'approve' ? 'manager' : i.clearedBy, comments: note ? [...i.comments, { at: nowIso(), by: manager, text: `${label}: ${note}` }] : i.comments }
                : i,
            ),
            auditEvents: [ev(manager, 'human', `${label} (${caseId}).`, c.invoiceId), ...s.auditEvents],
          }));
        },

        addManualInvoice: (form) => {
          const id = `inv-${form.invoiceNo.toLowerCase()}-${Date.now()}`;
          const supplier = get().suppliers.find((x) => x.id === form.supplierId);
          const po = get().purchaseOrders.find((p) => p.id === form.poId);
          const header = {
            poId: form.poId, contractId: po?.contractId ?? '', vessel: form.vessel, voyage: form.voyage,
            port: supplier?.port ?? ('Singapore' as const), serviceDate: nowIso().slice(0, 10),
            supplierTaxId: supplier?.taxId ?? '', currency: 'USD',
          };
          const inv: Invoice = {
            ...header,
            id,
            invoiceNo: form.invoiceNo,
            supplierId: form.supplierId,
            poId: form.poId,
            grnIds: [],
            source: 'Manual',
            status: 'processing',
            vessel: form.vessel,
            voyage: form.voyage,
            port: supplier?.port ?? 'Singapore',
            receivedAt: nowIso(),
            invoiceDate: nowIso().slice(0, 10),
            currency: 'USD',
            amount: form.amount,
            lines: [{ description: 'As per attached invoice', qty: 1, unit: 'lot', unitPrice: form.amount, amount: form.amount }],
            imagePath: `/samples/invoices/${form.invoiceNo}.png`,
            checks: {
              completeness: completenessChecks(header, supplier?.type ?? 'terminal'),
              ...buildLaterChecks({ 'm-grn': ['review', 'Manual upload: no GRN / service confirmation linked yet.'] }),
            },
            suggestedAction: { action: 'override', rationale: `Manual upload reason: "${form.reason}". Check the proof, then continue.` },
            manualUpload: { reason: form.reason, proofFileName: form.proofFileName, fileName: form.fileName },
            comments: [],
          };
          set((s) => ({
            invoices: [inv, ...s.invoices],
            invoiceConnectors: s.invoiceConnectors.map((c) =>
              c.id === 'manual' ? { ...c, received: c.received + 1, lastSync: nowIso() } : c,
            ),
            auditEvents: [ev(USERS.admin.name, 'human', `Manual upload: ${form.invoiceNo} (${form.reason}).`, id), ...s.auditEvents],
          }));
          // Agents "finish" the checks shortly after upload.
          setTimeout(() => {
            patchInvoice(id, () => ({ status: 'needs_action' }), ev('Agent: Completeness', 'agent', 'Checks done; needs review.', id));
          }, 4000);
          return id;
        },

        tickPipeline: () =>
          set((s) => {
            const p = s.pipeline;
            const feed: AuditEvent[] = [];
            let { passed, flagged, seq } = p;
            const items: PipelineItem[] = [];
            for (const it of p.items) {
              const idx = PIPELINE_STAGES.indexOf(it.stage);
              // Each stage has a small chance to flag the invoice to a human.
              if (idx > 0 && Math.random() < 0.08) {
                flagged++;
                feed.push(ev(AGENT_NAME[it.stage], 'agent', `${it.invoiceNo} flagged for review (${stageLabel[it.stage as Exclude<PipelineStage, 'ingest'>]}).`));
                continue;
              }
              if (idx === PIPELINE_STAGES.length - 1) {
                passed++;
                feed.push(ev(AGENT_NAME[it.stage], 'agent', `${it.invoiceNo} passed all checks → payment queue.`));
                continue;
              }
              if (Math.random() < 0.6) {
                const next = PIPELINE_STAGES[idx + 1];
                items.push({ ...it, stage: next });
                feed.push(ev(AGENT_NAME[next], 'agent', `Picked up ${it.invoiceNo} from ${it.supplierName}.`));
              } else {
                items.push(it);
              }
            }
            // New arrivals.
            const arrivals = Math.random() < 0.7 ? 1 : 0;
            for (let k = 0; k < arrivals; k++) {
              const [pfx, name] = SIM_SUPPLIERS[Math.floor(Math.random() * SIM_SUPPLIERS.length)];
              const invoiceNo = `${pfx}-26-${(6000 + seq).toString()}`;
              seq++;
              items.push({ id: invoiceNo, invoiceNo, supplierName: name, stage: 'ingest', outcome: 'pass' });
              feed.push(ev(AGENT_NAME.ingest, 'agent', `Received ${invoiceNo} from ${name}.`));
            }
            return { pipeline: { items, passed, flagged, seq, feed: [...feed.reverse(), ...p.feed].slice(0, 40) } };
          }),

        resetDemo: () => set({ ...getSeed(), pipeline: initialPipeline() }),
      };
    },
    {
      name: 'iaw-demo-state-v2',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        const { pipeline, ...rest } = s;
        return rest;
      },
    },
  ),
);
