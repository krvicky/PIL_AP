/**
 * Deterministic audit trails for every seeded invoice.
 * Hero invoices (H1–H7) get the complete version: "started" and "finished" for every check stage,
 * the extracted values and every document consulted. Other invoices get a simpler trail.
 */
import type { AuditEvent, Case, CheckStage, DocRef, GoodsReceipt, Invoice, QueueName, Supplier } from '../types';
import { AGENT_ROLE, INTAKE_AGENT, SYSTEM, queueOf } from './agents';
import { CHECK_STAGES, firstFinding, stageLabel, stageOutcome } from './checks';
import { PEOPLE } from './names';

const ACTION_TEXT = {
  approve: 'Approve to Payables queue',
  send_back: 'Send back to supplier',
  override: 'Override and continue',
  escalate: 'Escalate to manager',
  ask_info: 'Ask for additional information',
} as const;

const addSeconds = (iso: string, s: number) => new Date(new Date(iso).getTime() + s * 1000).toISOString();
const fmtUsd = (n: number) => `USD ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface TrailInput {
  invoices: Invoice[];
  cases: Case[];
  suppliers: Supplier[];
  goodsReceipts: GoodsReceipt[];
}

export function channelDetail(inv: Invoice, supplier?: Supplier) {
  switch (inv.source) {
    case 'Email':
      return `From ${inv.senderEmail ?? `billing@${supplier?.emailDomain ?? 'supplier.example'}`} · Subject "Invoice ${inv.invoiceNo} – ${supplier?.name ?? ''}" · 1 PDF attachment`;
    case 'EDI':
      return `EDIFACT INVOIC message ${inv.invoiceNo} from ${supplier?.name ?? 'supplier'}`;
    case 'SharePoint':
      return `File /sites/AP/Shared Documents/Invoices/${(supplier?.name ?? 'Supplier').split(' ').slice(0, 2).join(' ')}/${inv.invoiceNo}.pdf`;
    case 'Manual':
      return `Uploaded by ${PEOPLE.admin}. Reason: ${inv.manualUpload?.reason ?? 'Paper invoice received at port office'}. Proof: ${inv.manualUpload?.proofFileName ?? 'supplier-cover-email.pdf'}`;
  }
}

export function extractionDetail(inv: Invoice, detailed: boolean) {
  const lines = `${inv.lines.length} line${inv.lines.length === 1 ? '' : 's'}, total ${inv.currency} ${inv.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  if (!detailed) return `Header fields and ${lines} extracted.`;
  return `Invoice ${inv.invoiceNo} dated ${inv.invoiceDate}; PO ${inv.poId}; contract ${inv.contractId || 'not stated'}; `
    + `vessel ${inv.vessel || 'not stated'}; voyage ${inv.voyage || 'blank'}; ${inv.route ? `route ${inv.route}` : `port ${inv.port}`}; `
    + `currency ${inv.currency}. ${lines}.`;
}

/** Documents an agent consulted for a stage. */
export function stageDocs(inv: Invoice, stage: CheckStage): DocRef[] {
  const evidence = inv.checks[stage].flatMap((c) => c.evidence ?? []);
  const docs: DocRef[] = [];
  if (stage === 'contract' && inv.contractId) docs.push({ kind: 'contract', id: inv.contractId, label: `Contract ${inv.contractId}` });
  if (stage === 'threeWay') {
    docs.push({ kind: 'po', id: inv.poId, label: `PO ${inv.poId}` });
    inv.grnIds.forEach((g) => docs.push({ kind: 'grn', id: g, label: g }));
  }
  for (const e of evidence) if (!docs.some((d) => d.kind === e.kind && d.id === e.id)) docs.push(e);
  return docs;
}

/** Plain-English result of a finished stage. */
export function stageResultDetail(inv: Invoice, stage: CheckStage) {
  const checks = inv.checks[stage].filter((c) => c.result !== 'na');
  const findings = checks.filter((c) => c.result === 'fail' || c.result === 'review');
  if (!findings.length) return `Passed: ${checks.length} check${checks.length === 1 ? '' : 's'} clean.`;
  const verb = findings.some((f) => f.result === 'fail') ? 'Failed' : 'Needs review';
  return `${verb}: ${findings.map((f) => f.reason).join(' ')}`;
}

export function seedAuditTrail({ invoices, cases, suppliers }: TrailInput): { events: AuditEvent[]; statusSince: Map<string, string> } {
  const events: AuditEvent[] = [];
  const statusSince = new Map<string, string>();

  for (const inv of invoices) {
    const detailed = !!inv.hero;
    const supplier = suppliers.find((s) => s.id === inv.supplierId);
    let n = 0;
    let queue: QueueName | undefined;
    // All seeded times are normalised to UTC ISO so the trail sorts correctly.
    const push = (e: Omit<AuditEvent, 'id' | 'invoiceId'>) => events.push({ ...e, at: new Date(e.at).toISOString(), id: `EV-${inv.id}-${String(n++).padStart(3, '0')}`, invoiceId: inv.id });
    const move = (at: string, to: QueueName, actor = SYSTEM) => {
      push({ at, actorType: 'system', actor, action: queue ? `Moved from ${queue} to ${to}` : `Entered ${to}`, fromQueue: queue, toQueue: to });
      queue = to;
      statusSince.set(inv.id, new Date(at).toISOString());
    };
    const t0 = inv.receivedAt;

    // Arrival and extraction
    push({ at: t0, actorType: inv.source === 'Manual' ? 'human' : 'system', actor: inv.source === 'Manual' ? PEOPLE.admin : SYSTEM,
      action: `Received via ${inv.source === 'Manual' ? 'manual upload' : inv.source}`, detail: channelDetail(inv, supplier),
      comment: inv.source === 'Manual' ? inv.manualUpload?.reason ?? 'Paper invoice received at port office' : undefined });
    move(t0, 'With agents');
    push({ at: addSeconds(t0, 35), actorType: 'agent', actor: INTAKE_AGENT, action: 'Extracted invoice fields', detail: extractionDetail(inv, detailed),
      docs: detailed ? [{ kind: 'invoice', id: inv.id, label: `Invoice ${inv.invoiceNo}` }] : undefined });
    if (inv.status === 'processing') continue; // agents still working

    // Check stages
    let t = addSeconds(t0, 60);
    CHECK_STAGES.forEach((stage) => {
      const outcome = stageOutcome(inv.checks[stage]);
      if (outcome === 'not_run') return;
      if (detailed) push({ at: t, actorType: 'agent', actor: AGENT_ROLE[stage], action: `${stageLabel[stage]} started` });
      t = addSeconds(t, detailed ? 30 : 20);
      push({ at: t, actorType: 'agent', actor: AGENT_ROLE[stage], action: `${stageLabel[stage]} finished`,
        detail: stageResultDetail(inv, stage), docs: stageDocs(inv, stage) });
      t = addSeconds(t, 20);
      if (stage === 'completeness' && inv.deferredChecks) {
        push({ at: t, actorType: 'agent', actor: AGENT_ROLE.completeness, action: 'Other checks paused',
          detail: 'Contract, 3-way match and pattern checks wait until the missing information is resolved.' });
      }
    });

    // Suggested action drafted by an agent
    const finding = firstFinding(inv.checks);
    if (finding && inv.clearedBy !== 'agents') {
      const s = inv.suggestedAction;
      push({ at: addSeconds(t, 15), actorType: 'agent', actor: AGENT_ROLE[finding.stage], action: 'Drafted suggested action',
        detail: `${ACTION_TEXT[s.action]}: ${s.rationale}${s.draft ? ` Draft: "${s.draft.subject}".` : ''}` });
    }

    // Routing out of the agents
    const kase = cases.find((c) => c.invoiceId === inv.id);
    const routedAt = inv.clearedBy === 'agents' && inv.clearedAt ? inv.clearedAt : addSeconds(t, 40);
    if (inv.clearedBy === 'agents') {
      move(routedAt, 'Payables queue');
    } else if (kase && !kase.escalatedBy.includes('(AP Analyst)')) {
      push({ at: kase.escalatedAt, actorType: 'agent', actor: kase.escalatedBy, action: 'Escalated to the manager', detail: `${kase.id}: ${kase.headline}` });
      move(kase.escalatedAt, 'Escalated');
    } else if (inv.hold && inv.placedBy === 'agents') {
      push({ at: inv.hold.since, actorType: 'agent', actor: inv.hold.by, action: 'Put on hold',
        detail: `Reason: ${inv.hold.reason}`, comment: inv.hold.comment });
      move(inv.hold.since, 'On hold');
    } else {
      move(routedAt, 'Needs action');
    }

    // People acting on seeded invoices
    if (kase && kase.escalatedBy.includes('(AP Analyst)')) {
      const msg = kase.thread[0];
      push({ at: kase.escalatedAt, actorType: 'human', actor: PEOPLE.analyst, action: `Escalated to the manager (${kase.id})`,
        detail: `Priority: ${kase.priority}`, comment: msg?.text });
      move(kase.escalatedAt, 'Escalated');
    }
    if (inv.hold && inv.placedBy !== 'agents') {
      push({ at: inv.hold.since, actorType: 'human', actor: inv.hold.by, action: 'Put on hold',
        detail: `Reason: ${inv.hold.reason}${inv.hold.followUp ? ` · follow up by ${inv.hold.followUp}` : ''}`, comment: inv.hold.comment });
      move(inv.hold.since, 'On hold');
    }

    // Generated history: how a person resolved it
    if (inv.historical && inv.clearedBy !== 'agents') {
      const c = inv.comments[0];
      if (inv.clearedBy === 'manager') {
        const at = addSeconds(inv.receivedAt, 24 * 3600);
        push({ at, actorType: 'human', actor: PEOPLE.analyst, action: 'Escalated to the manager', comment: 'Need your approval.' });
        move(at, 'Escalated');
      }
      if (c) {
        const action = inv.status === 'payables_queue'
          ? inv.clearedBy === 'manager' ? 'Manager approved' : inv.overbilledAmount === undefined && inv.checks.completeness.some((x) => x.result === 'review') ? 'Override and continue' : 'Approved to Payables queue'
          : inv.status === 'sent_back' ? 'Sent back to the supplier' : 'Rejected';
        push({ at: c.at, actorType: 'human', actor: c.by, action, comment: c.text,
          detail: inv.overbilledAmount ? `Credit requested: ${fmtUsd(inv.overbilledAmount)}` : undefined });
        move(c.at, queueOf(inv.status));
      }
    }
  }
  return { events: events.sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)), statusSince };
}
