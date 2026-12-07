export type Persona = 'analyst' | 'manager' | 'admin';

export type SupplierType = 'terminal' | 'port-agent' | 'bunker' | 'haulier' | 'depot' | 'feeder';
export type Port = 'Singapore' | 'Port Klang' | 'Jebel Ali' | 'Mombasa' | 'Qingdao';

export interface Supplier {
  id: string;
  name: string;
  type: SupplierType;
  country: string;
  port: Port;
  taxId: string;
  /** Remittance account on the supplier master (masked). */
  bankAccount: string;
  /** Last 12 months of invoicing, used by pattern watch. */
  history12m: { count: number; avgAmount: number };
  emailDomain: string;
  phone: string;
  address: string;
}

/** A link to an on-screen document generated from the data. */
export type DocKind = 'invoice' | 'po' | 'grn' | 'contract' | 'addendum' | 'approval_email';
export interface DocRef {
  kind: DocKind;
  id: string;
  label?: string;
}

export type ContractSource = 'Email' | 'SharePoint' | 'SAP Ariba' | 'Oracle' | 'Icertis';
export type ContractStatus = 'active' | 'expiring' | 'expired' | 'draft';

export interface RateCardLine {
  item: string;
  unit: string;
  rate: number;
  currency: string;
}
export interface DiscountTier {
  fromQty: number;
  toQty: number | null;
  discountPct: number;
}
/** Source document for an amendment or a time-bound approval. Rendered on screen. */
export interface SourceDoc {
  docType: 'email' | 'addendum';
  /** File name or email subject shown as the link text. */
  docRef: string;
  title: string;
  body: string[];
  from?: string;
  to?: string;
  subject?: string;
  /** Date the email was sent or the addendum signed. */
  sentOn?: string;
}
export interface Amendment extends SourceDoc {
  id: string;
  date: string;
  summary: string;
}
export interface TempRateApproval extends SourceDoc {
  id: string;
  item: string;
  rate: number;
  validFrom: string;
  validTo: string;
  reason: string;
  approvedBy: string;
}
export interface Contract {
  id: string;
  supplierId: string;
  serviceType: string;
  validFrom: string;
  validTo: string;
  status: ContractStatus;
  source: ContractSource;
  currency: string;
  rateCard: RateCardLine[];
  discountTiers: DiscountTier[];
  /** Volume billed so far in the current discount period (drives the threshold tracker). */
  volumeYtd: number;
  volumeUnit?: string;
  amendments: Amendment[];
  tempRateApprovals: TempRateApproval[];
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  contractId: string;
  description: string;
  currency: string;
  value: number;
  quantity: number;
  unit: string;
  consumedValue: number;
  consumedQty: number;
  createdAt: string;
  blanket?: boolean;
}

export interface ReceiptLine {
  description: string;
  qty: number;
  unit: string;
}
export interface GoodsReceipt {
  id: string;
  poId: string;
  /** Receipt document type, e.g. "Bunker Delivery Note". */
  docType: string;
  date: string;
  lines: ReceiptLine[];
  port: Port;
  vessel: string;
  voyage?: string;
}

export type InvoiceSourceType = 'EDI' | 'Email' | 'SharePoint' | 'Manual';
export type InvoiceStatus =
  | 'processing'
  | 'needs_action'
  | 'payables_queue'
  | 'on_hold'
  | 'escalated'
  | 'sent_back'
  | 'rejected';

export type CheckStage = 'completeness' | 'contract' | 'threeWay' | 'pattern';
/** na = not required for this supplier type; not_run = waiting for an earlier stage. */
export type CheckOutcome = 'pass' | 'fail' | 'review' | 'na' | 'not_run';

export interface CheckResult {
  id: string;
  label: string;
  result: CheckOutcome;
  reason: string;
  evidence?: DocRef[];
  /** Warning that never stops the invoice (amber flag), e.g. PO nearly used up, contract about to expire. */
  highlightOnly?: boolean;
}

/** Numbers behind a finding, so validation-engine thresholds can re-judge it. */
export interface FindingMetric {
  /** Variance as a % of the expected value (rate, amount or quantity). */
  pct?: number;
  /** Largest variance amount on a line, USD. */
  amount?: number;
  /** Expected value of that line, USD. */
  base?: number;
  /** Multiple of the supplier's 12-month average. */
  multiple?: number;
  /** Days outside the supplier's usual billing cycle. */
  days?: number;
}
/** A raw finding from the agents, before the validation engine applies its settings. */
export interface RawFinding {
  result: CheckOutcome;
  reason: string;
  evidence?: DocRef[];
  metric?: FindingMetric;
}
export type StageChecks = Record<CheckStage, CheckResult[]>;

export interface InvoiceLine {
  description: string;
  qty: number;
  unit: string;
  unitPrice: number;
  amount: number;
}

export type SuggestedActionType = 'approve' | 'send_back' | 'override' | 'escalate' | 'ask_info';
export interface DraftMessage {
  kind: 'email' | 'credit_note' | 'quantity_dispute' | 'internal_request';
  to: string;
  subject: string;
  body: string[];
}
export interface SuggestedAction {
  action: SuggestedActionType;
  rationale: string;
  draft?: DraftMessage;
}

export interface InvoiceComment {
  at: string;
  by: string;
  text: string;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  supplierId: string;
  poId: string;
  contractId: string;
  grnIds: string[];
  source: InvoiceSourceType;
  status: InvoiceStatus;
  /** Header fields as extracted from the invoice. '' means missing. */
  vessel: string;
  voyage: string;
  port: Port;
  route?: string;
  serviceDate: string;
  supplierTaxId: string;
  bankDetails: string;
  /** Reference of the GRN / service confirmation document. '' = none quoted. */
  serviceConfirmationRef: string;
  receivedAt: string;
  invoiceDate: string;
  currency: string;
  senderEmail?: string;
  amount: number;
  lines: InvoiceLine[];
  imagePath: string;
  checks: StageChecks;
  /** Raw agent findings by check id; the validation engine turns these into `checks`. */
  findings?: Record<string, RawFinding>;
  /** Suggested action as originally drafted; the engine picks from it or drafts a new one. */
  baseSuggestion?: SuggestedAction;
  /** Analyst override comment on a completeness failure (fails show as overridden). */
  completenessOverride?: string;
  /** Who put the invoice where it is now. The engine only moves invoices placed by agents. */
  placedBy?: 'agents' | 'person';
  /** Results for stages 2–4, held back while the completeness check fails. */
  deferredChecks?: Omit<StageChecks, 'completeness'>;
  suggestedAction: SuggestedAction;
  manualUpload?: { reason: string; proofFileName: string; fileName: string };
  comments: InvoiceComment[];
  /** Header fields not printed on the invoice, and the document the agents took them from. */
  fieldSources?: Partial<Record<CorrectableField | 'port', string>>;
  /** When the invoice entered its current queue. */
  statusSince?: string;
  /** Set while the invoice is on hold. */
  hold?: InvoiceHold;
  /** Scripted hero invoice number (1–7). Pinned to the top of queues. */
  hero?: number;
  clearedBy?: 'agents' | 'analyst' | 'manager';
  /** 'Agents' or the person who cleared it to the Payables queue. */
  clearedByName?: string;
  /** When it reached the Payables queue. */
  clearedAt?: string;
  /** When an exception was resolved (cleared, sent back or rejected). */
  closedAt?: string;
  /** Payment terms are 30 days from the invoice date. */
  dueDate: string;
  /** Paid in an earlier payment run (generated history only). Paid invoices have left the queue. */
  paidOn?: string;
  /** Hero-specific agent verdict. Cleared when a person changes the status; then it is derived. */
  verdict?: AgentVerdict;
  /** Intake progress shown by the stepper: number of check stages completed (0–4). */
  intakeStep?: number;
  /** True for generated history (Sep–Nov). */
  historical?: boolean;
  /** Amount the agents found billed above what is due. Feeds the Insights KPI. */
  overbilledAmount?: number;
}

/** Fields an analyst can correct when overriding a completeness failure. */
export type CorrectableField =
  | 'poId' | 'contractId' | 'vessel' | 'voyage' | 'serviceDate' | 'supplierTaxId' | 'currency' | 'bankDetails' | 'serviceConfirmationRef';

export type HoldReason = 'Awaiting supplier response' | 'Awaiting internal clarification' | 'Awaiting document' | 'Other';
export interface InvoiceHold {
  reason: HoldReason;
  comment: string;
  since: string;
  followUp?: string;
  by: string;
}

/** A message between analyst and manager on an escalated case. */
export interface CaseMessage {
  id: string;
  at: string;
  by: string;
  role: 'analyst' | 'manager';
  text: string;
}

export interface SimilarCase {
  id: string;
  scope: 'same' | 'other';
  supplierName: string;
  invoiceNo: string;
  summary: string;
  resolution: string;
  resolvedOn: string;
}

export type CaseDecision = 'approve' | 'reject' | 'request_info';
export interface Case {
  id: string;
  invoiceId: string;
  category: string;
  headline: string;
  escalatedBy: string;
  escalatedAt: string;
  narrative: string[];
  similarCases: SimilarCase[];
  recommendation: { action: CaseDecision; rationale: string };
  decision?: { outcome: CaseDecision; note: string; at: string; by: string };
  priority: 'normal' | 'high';
  /** Analyst ↔ manager messages, oldest first. */
  thread: CaseMessage[];
}

export type ActorType = 'agent' | 'human' | 'system';
/** The queues an invoice can sit in. "With agents" is the time the agents are checking it. */
export type QueueName = 'With agents' | 'Needs action' | 'On hold' | 'Escalated' | 'Payables queue' | 'Sent back' | 'Rejected';

/** One line of an invoice's audit trail. */
export interface AuditEvent {
  id: string;
  at: string;
  invoiceId?: string;
  actorType: ActorType;
  /** Agent role ("Contract agent"), person name, or "System". */
  actor: string;
  /** Short action, e.g. "Contract check finished". */
  action: string;
  /** Plain-English detail. */
  detail?: string;
  /** A person's comment attached to this action. */
  comment?: string;
  /** Documents consulted or referenced. */
  docs?: DocRef[];
  fromQueue?: QueueName;
  toQueue?: QueueName;
}

export interface Connector {
  id: string;
  name: string;
  kind: 'invoice' | 'contract';
  status: 'connected' | 'syncing' | 'error' | 'manual';
  lastSync: string;
  received: number;
  description: string;
}


/** Plain-English verdict written by the agents for an invoice. */
export interface AgentVerdict {
  headline: string;
  /** One line for the queue column. */
  short: string;
  narration: string[];
  evidence?: DocRef;
  /** Stage outcomes this text was written for; when the checks change, the verdict is derived instead. */
  forOutcomes?: string;
}

export type ExceptionCategory =
  | 'Missing information'
  | 'Rate variance'
  | 'Quantity variance'
  | 'PO limit'
  | 'Unusual pattern'
  | 'Duplicate';
