import type { CheckStage, HoldReason, InvoiceStatus, QueueName } from '../types';

/** Agents are named by role in the audit trail. */
export const INTAKE_AGENT = 'Intake agent';
export const AGENT_ROLE: Record<CheckStage, string> = {
  completeness: 'Completeness agent',
  contract: 'Contract agent',
  threeWay: 'Matching agent',
  pattern: 'Pattern agent',
};
export const SYSTEM = 'System';

export const queueOf = (status: InvoiceStatus): QueueName => ({
  processing: 'With agents',
  needs_action: 'Needs action',
  on_hold: 'On hold',
  escalated: 'Escalated',
  payables_queue: 'Payables queue',
  sent_back: 'Sent back',
  rejected: 'Rejected',
} as const)[status];

/** Queues where a person still has to act. */
export const OPEN_STATUSES: InvoiceStatus[] = ['needs_action', 'on_hold', 'escalated'];
export const isOpen = (status: InvoiceStatus) => OPEN_STATUSES.includes(status);

export const HOLD_REASONS: HoldReason[] = [
  'Awaiting supplier response', 'Awaiting internal clarification', 'Awaiting document', 'Other',
];

export const ESCALATION_CHIPS = [
  'Usual case for this supplier',
  'Need your approval',
  'Please review the rate variance',
  'Source needs verification',
];
