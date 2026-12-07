import type { AuditEvent, Case, Invoice } from '../types';
import { CHECK_STAGES, stageLabel } from './checks';
import { addMinutes } from './demoClock';
import { PEOPLE } from './names';

/** Deterministic audit trail for every seeded invoice: intake, each agent check, routing and human resolution. */
export function seedAuditTrail(invoices: Invoice[], cases: Case[]): AuditEvent[] {
  const events: AuditEvent[] = [];
  for (const inv of invoices) {
    if (inv.status === 'processing') {
      events.push({ id: `EV-${inv.id}-0`, at: inv.receivedAt, actor: 'Agent: Ingest', kind: 'agent', invoiceId: inv.id, message: `Received via ${inv.source}. Checks in progress.` });
      continue;
    }
    let n = 0;
    const push = (minutes: number | string, actor: string, kind: AuditEvent['kind'], message: string) =>
      events.push({ id: `EV-${inv.id}-${n++}`, at: typeof minutes === 'string' ? minutes : addMinutes(inv.receivedAt, minutes), actor, kind, invoiceId: inv.id, message });

    push(0, inv.source === 'Manual' ? PEOPLE.admin : 'Agent: Ingest', inv.source === 'Manual' ? 'human' : 'agent',
      inv.source === 'Manual' ? 'Uploaded manually.' : `Received via ${inv.source}; fields extracted.`);
    CHECK_STAGES.forEach((stage, i) => {
      const checks = inv.checks[stage];
      if (checks.every((c) => c.result === 'not_run')) return;
      const findings = checks.filter((c) => c.result === 'fail' || c.result === 'review');
      push(i + 1, `Agent: ${stageLabel[stage]}`, 'agent', findings.length
        ? `${findings.length} finding${findings.length > 1 ? 's' : ''}: ${findings.map((f) => f.label.toLowerCase()).join(', ')}.`
        : 'Passed.');
    });
    if (inv.deferredChecks) push(2, 'Agent: Completeness check', 'agent', 'Other checks paused until the missing information is resolved.');

    const kase = cases.find((c) => c.invoiceId === inv.id);
    const routedAt = 5;
    if (inv.clearedBy === 'agents') {
      push(inv.clearedAt ?? routedAt, 'Agent: Routing', 'agent', 'Cleared to the Payables queue with no human touch.');
    } else if (kase && kase.escalatedBy.startsWith('Agent')) {
      push(kase.escalatedAt, kase.escalatedBy, 'agent', `Escalated to the manager (${kase.id}).`);
    } else {
      push(routedAt, 'Agent: Routing', 'agent', 'Sent to the analyst queue for review.');
      if (kase) push(kase.escalatedAt, PEOPLE.analyst, 'human', `Escalated to the manager (${kase.id}).`);
    }

    // Generated history: how a person resolved it.
    if (inv.historical && inv.clearedBy !== 'agents') {
      const c = inv.comments[0];
      if (inv.clearedBy === 'manager') push(24 * 60, PEOPLE.analyst, 'human', 'Escalated to the manager.');
      const verb = inv.status === 'payables_queue' ? 'Approved to the Payables queue' : inv.status === 'sent_back' ? 'Sent back to the supplier' : 'Rejected';
      if (c) push(c.at, c.by, 'human', `${verb}: ${c.text}`);
    }
  }
  return events.sort((a, b) => b.at.localeCompare(a.at));
}
