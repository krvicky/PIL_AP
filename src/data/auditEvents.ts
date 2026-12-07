import type { AuditEvent } from '../types';

export const auditEvents: AuditEvent[] = [
  { id: 'EV-1', at: '2026-12-01T03:00:00', actor: 'Agent: Pattern watch', kind: 'agent', invoiceId: 'inv-ysd-26-2210', message: 'Flagged possible duplicate of YSD-26-2201 and escalated.' },
  { id: 'EV-2', at: '2026-12-02T16:05:00', actor: 'Priya Nair', kind: 'human', invoiceId: 'inv-gcs-26-0912', message: 'Escalated to manager: rate variance.' },
  { id: 'EV-3', at: '2026-12-03T17:10:00', actor: 'Agent: 3-way match', kind: 'agent', invoiceId: 'inv-smf-26-7745', message: 'PO balance exceeded; escalated.' },
];
