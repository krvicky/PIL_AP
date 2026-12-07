import { RotateCcw } from 'lucide-react';
import { Button, PageHeader, Panel } from '../../components/ui';
import { isOpen } from '../../data/agents';
import { RULE_COLUMNS, RULE_FIELDS, type RuleField } from '../../data/checkRules';
import { fmtDateTime } from '../../format';
import { useStore } from '../../store/useStore';
import { useToast } from '../../store/useToast';
import type { SupplierType } from '../../types';

/** Admin › Check rules: which invoice fields the Completeness check requires for each supplier type. */
export function Rules() {
  const { checkRules, rulesChangedBy, rulesChangedAt, setCheckRule, resetCheckRules, suppliers, invoices } = useStore();
  const toast = useToast((s) => s.show);
  const announce = (n: number) => toast(`Rules updated. ${n} open invoice${n === 1 ? '' : 's'} re-checked.`);

  const openCount = (type: SupplierType) => invoices.filter((i) =>
    isOpen(i.status) && suppliers.find((s) => s.id === i.supplierId)?.type === type).length;
  const toggle = (type: SupplierType, field: RuleField) => announce(setCheckRule(type, field, !checkRules[type][field]));

  return (
    <div>
      <PageHeader
        title="Check rules"
        subtitle="Tick a field to make it mandatory for that supplier type. The Completeness check uses these rules, and open invoices are re-checked as soon as you change one."
        actions={<Button variant="secondary" onClick={() => announce(resetCheckRules())}><RotateCcw size={15} /> Reset to defaults</Button>}
      />
      <Panel className="overflow-hidden">
        <table className="w-full border-collapse text-base">
          <thead>
            <tr className="border-b border-ta-grey-150 bg-ta-grey-50">
              <th className="label-caps px-4 py-3 text-left">Invoice field</th>
              {RULE_COLUMNS.map((c) => (
                <th key={c.type} className="px-3 py-3 text-center">
                  <div className="label-caps">{c.label}</div>
                  <div className="text-caption font-normal text-ta-grey-600">{openCount(c.type)} open</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RULE_FIELDS.map((f) => (
              <tr key={f.field} className="border-b border-ta-grey-150 last:border-0 hover:bg-ta-tint-2">
                <td className="px-4 py-2.5 font-medium">{f.label}</td>
                {RULE_COLUMNS.map((c) => (
                  <td key={c.type} className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      className="h-4 w-4 cursor-pointer accent-ta-orange"
                      checked={checkRules[c.type][f.field]}
                      onChange={() => toggle(c.type, f.field)}
                      aria-label={`${f.label} required for ${c.label}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-sm text-ta-grey-700">
        Last changed by <span className="font-medium text-black">{rulesChangedBy}</span> · {fmtDateTime(rulesChangedAt)}
      </p>
    </div>
  );
}
