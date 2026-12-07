import type { SupplierType } from '../types';

/** Invoice header fields the Completeness check can require. */
export type RuleField =
  | 'poId' | 'contractId' | 'vessel' | 'voyage' | 'port' | 'serviceDate'
  | 'supplierTaxId' | 'currency' | 'bankDetails' | 'serviceConfirmationRef';

export const RULE_FIELDS: { field: RuleField; label: string }[] = [
  { field: 'poId', label: 'PO number' },
  { field: 'contractId', label: 'Contract reference' },
  { field: 'vessel', label: 'Vessel name' },
  { field: 'voyage', label: 'Voyage number' },
  { field: 'port', label: 'Port' },
  { field: 'serviceDate', label: 'Service date' },
  { field: 'supplierTaxId', label: 'Supplier tax ID' },
  { field: 'currency', label: 'Currency' },
  { field: 'bankDetails', label: 'Bank details' },
  { field: 'serviceConfirmationRef', label: 'Service confirmation reference' },
];

export const RULE_COLUMNS: { type: SupplierType; label: string }[] = [
  { type: 'terminal', label: 'Terminal' },
  { type: 'port-agent', label: 'Port agency' },
  { type: 'haulier', label: 'Haulage' },
  { type: 'feeder', label: 'Feeder' },
  { type: 'depot', label: 'Depot' },
  { type: 'bunker', label: 'Bunker' },
];

/** true = the field must be present on the invoice for this supplier type. */
export type CheckRules = Record<SupplierType, Record<RuleField, boolean>>;

const all = (): Record<RuleField, boolean> =>
  Object.fromEntries(RULE_FIELDS.map((f) => [f.field, true])) as Record<RuleField, boolean>;

/** Everything required, except vessel name and voyage number for container depots. */
export const DEFAULT_RULES: CheckRules = {
  terminal: all(),
  'port-agent': all(),
  haulier: all(),
  feeder: all(),
  depot: { ...all(), vessel: false, voyage: false },
  bunker: all(),
};

export const ruleColumnLabel = (t: SupplierType) => RULE_COLUMNS.find((c) => c.type === t)?.label ?? t;
