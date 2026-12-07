/** Pure helpers for an invoice's audit trail: ordering, summary figures and CSV export. */
import { queueOf } from '../data/agents';
import type { AuditEvent, Invoice, QueueName } from '../types';

/** The invoice's events, oldest first (stable for equal timestamps). */
export const invoiceTrail = (events: AuditEvent[], invoiceId: string) =>
  events.filter((e) => e.invoiceId === invoiceId).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));

const PEOPLE_QUEUES: QueueName[] = ['Needs action', 'On hold', 'Escalated'];
const FINAL: Invoice['status'][] = ['payables_queue', 'sent_back', 'rejected'];

export interface TrailSummary {
  receivedAt: string;
  queue: QueueName;
  totalAgeMs: number;
  inQueueMs: number;
  agentMs: number;
  peopleMs: number;
  humanTouches: number;
}

export function trailSummary(inv: Invoice, trail: AuditEvent[], nowIso: string): TrailSummary {
  const now = new Date(nowIso).getTime();
  const moves = trail.filter((e) => e.toQueue);
  let agentMs = 0;
  let peopleMs = 0;
  moves.forEach((m, i) => {
    const start = new Date(m.at).getTime();
    const end = i + 1 < moves.length ? new Date(moves[i + 1].at).getTime() : now;
    const span = Math.max(0, end - start);
    if (m.toQueue === 'With agents') agentMs += span;
    else if (PEOPLE_QUEUES.includes(m.toQueue!)) peopleMs += span;
  });
  const endOfLife = FINAL.includes(inv.status) ? new Date(inv.closedAt ?? inv.clearedAt ?? inv.statusSince ?? nowIso).getTime() : now;
  return {
    receivedAt: inv.receivedAt,
    queue: queueOf(inv.status),
    totalAgeMs: Math.max(0, endOfLife - new Date(inv.receivedAt).getTime()),
    inQueueMs: Math.max(0, now - new Date(inv.statusSince ?? inv.receivedAt).getTime()),
    agentMs,
    peopleMs,
    humanTouches: trail.filter((e) => e.actorType === 'human').length,
  };
}

const csvCell = (v: string | undefined) => `"${(v ?? '').replace(/"/g, '""')}"`;
export function trailCsv(trail: AuditEvent[]) {
  const header = ['Timestamp', 'Actor type', 'Actor', 'Action', 'Detail', 'Comment', 'Documents', 'From queue', 'To queue'];
  const rows = trail.map((e) => [
    e.at, e.actorType, e.actor, e.action, e.detail, e.comment, (e.docs ?? []).map((d) => d.label ?? d.id).join('; '), e.fromQueue, e.toQueue,
  ].map(csvCell).join(','));
  return [header.map(csvCell).join(','), ...rows].join('\n');
}
