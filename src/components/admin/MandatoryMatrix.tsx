import { RULE_COLUMNS, RULE_FIELDS, type CheckRules } from '../../data/checkRules';
import type { SupplierType } from '../../types';

/** Mandatory fields by supplier type: each cell means "this field must be present". */
export function MandatoryMatrix({ value, onChange, disabled }: { value: CheckRules; onChange: (next: CheckRules) => void; disabled?: boolean }) {
  const toggle = (type: SupplierType, field: (typeof RULE_FIELDS)[number]['field']) =>
    onChange({ ...value, [type]: { ...value[type], [field]: !value[type][field] } });
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-ta-grey-150">
          <th className="label-caps py-2 pr-3 text-left">Invoice field</th>
          {RULE_COLUMNS.map((c) => <th key={c.type} className="label-caps px-2 py-2 text-center">{c.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {RULE_FIELDS.map((f) => (
          <tr key={f.field} className="border-b border-ta-grey-150 last:border-0">
            <td className="py-1.5 pr-3">{f.label}</td>
            {RULE_COLUMNS.map((c) => (
              <td key={c.type} className="px-2 py-1.5 text-center">
                <input type="checkbox" className="h-4 w-4 cursor-pointer accent-ta-orange disabled:cursor-not-allowed"
                  disabled={disabled} checked={value[c.type][f.field]} onChange={() => toggle(c.type, f.field)}
                  aria-label={`${f.label} required for ${c.label}`} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
