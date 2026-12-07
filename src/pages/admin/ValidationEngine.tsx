import clsx from 'clsx';
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { MandatoryMatrix } from '../../components/admin/MandatoryMatrix';
import { ThresholdControl } from '../../components/admin/ThresholdControl';
import { Button, HeaderBar, PageHeader, Panel, Select } from '../../components/ui';
import { stageLabel } from '../../data/checks';
import {
  APPROVAL_THRESHOLDS, DEFAULT_ENGINE, ENGINE_CHECKS, RESPONSES, simulatePlacement,
  type CheckSetting, type EngineCheckId, type EngineConfig, type ResponseKind, type ThresholdKey,
} from '../../data/engine';
import { fmtDateTime } from '../../format';
import { useStore } from '../../store/useStore';
import { useToast } from '../../store/useToast';
import type { CheckStage } from '../../types';

const STAGES: CheckStage[] = ['completeness', 'contract', 'threeWay', 'pattern'];
const STAGE_TITLE: Record<CheckStage, string> = { ...stageLabel, threeWay: 'Three-way match' };
const APPROVAL_TEXT: Partial<Record<ThresholdKey, string>> = {
  managerApprovalAbove: 'Analysts cannot approve invoices above this amount; they go to the manager.',
  touchlessLimit: 'The largest invoice that can reach the Payables queue without a person.',
  ageAmberDays: 'Queue age shows an amber dot after this many days.',
  ageRedDays: 'Queue age shows a red dot after this many days.',
};

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={clsx('relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors', on ? 'bg-ta-orange' : 'bg-ta-grey-300')}>
      <span className={clsx('inline-block h-4 w-4 rounded-full bg-white shadow-card transition-transform', on ? 'translate-x-4' : 'translate-x-0.5')} />
    </button>
  );
}

/** Admin › Validation engine: the checks the agents run, their thresholds and what happens when one fails. */
export function ValidationEngine() {
  const { engine, engineChangedBy, engineChangedAt, applyEngineConfig, invoices, suppliers, purchaseOrders, contracts } = useStore();
  const toast = useToast((s) => s.show);
  const [draft, setDraft] = useState<EngineConfig>(() => structuredClone(engine));
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [matrixOpen, setMatrixOpen] = useState(false);
  const input = useMemo(() => ({ invoices, suppliers, purchaseOrders, contracts }), [invoices, suppliers, purchaseOrders, contracts]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(engine);
  const pendingImpact = useMemo(() => (dirty ? simulatePlacement(input, draft).length : 0), [dirty, input, draft]);
  /** Impact of one threshold's draft value against the saved settings. */
  const thresholdImpact = (k: ThresholdKey) =>
    draft.thresholds[k] === engine.thresholds[k] ? 0 : simulatePlacement(input, { ...engine, thresholds: { ...engine.thresholds, [k]: draft.thresholds[k] } }).length;

  const setCheck = (id: EngineCheckId, patch: Partial<CheckSetting>) =>
    setDraft((d) => ({ ...d, checks: { ...d.checks, [id]: { ...d.checks[id], ...patch } } }));
  const setThreshold = (k: ThresholdKey, v: number) => setDraft((d) => ({ ...d, thresholds: { ...d.thresholds, [k]: v } }));
  const save = () => {
    const n = applyEngineConfig(draft);
    toast(`Validation engine updated. ${n} open invoice${n === 1 ? '' : 's'} re-checked.`);
  };

  const thresholdCell = (keys: ThresholdKey[]) => (
    keys.length
      ? keys.map((k) => (
        <ThresholdControl key={k} k={k} value={draft.thresholds[k]} onChange={(v) => setThreshold(k, v)}
          impact={thresholdImpact(k)} dirty={draft.thresholds[k] !== engine.thresholds[k]} />
      ))
      : <span className="text-caption text-ta-grey-600">No threshold</span>
  );

  return (
    <div className="pb-20">
      <PageHeader
        title="Validation engine"
        subtitle="These are the checks the agents run on every invoice, in this order."
        actions={<Button variant="secondary" onClick={() => setDraft(structuredClone(DEFAULT_ENGINE))}><RotateCcw size={15} /> Reset to defaults</Button>}
      />

      <div className="space-y-5">
        {STAGES.map((stage, si) => {
          const checks = ENGINE_CHECKS.filter((c) => c.stage === stage);
          const stageOn = draft.stages[stage];
          const isCollapsed = collapsed[stage];
          return (
            <Panel key={stage} className="overflow-hidden">
              <div className="flex items-center gap-3 border-b border-ta-grey-150 px-4 py-3">
                <button type="button" onClick={() => setCollapsed((c) => ({ ...c, [stage]: !c[stage] }))} aria-label={isCollapsed ? 'Expand' : 'Collapse'}
                  className="rounded-bar p-1 text-ta-charcoal hover:bg-ta-grey-100">
                  {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                </button>
                <HeaderBar tier={stageOn ? 'secondary' : 'tertiary'}>{si + 1}. {STAGE_TITLE[stage]}</HeaderBar>
                <span className="text-sm text-ta-grey-700">{checks.filter((c) => draft.checks[c.id].enabled).length} of {checks.length} checks on</span>
                <span className="ml-auto flex items-center gap-2 text-sm">
                  {stageOn ? 'Stage on' : 'Stage off'}
                  <Switch on={stageOn} onChange={(v) => setDraft((d) => ({ ...d, stages: { ...d.stages, [stage]: v } }))} label={`${STAGE_TITLE[stage]} on or off`} />
                </span>
              </div>
              {!isCollapsed && (
                <table className={clsx('w-full border-collapse text-base', !stageOn && 'opacity-50')}>
                  <thead>
                    <tr className="border-b border-ta-grey-150 bg-ta-grey-50">
                      <th className="label-caps w-12 px-4 py-2 text-left">On</th>
                      <th className="label-caps w-[220px] px-3 py-2 text-left">Check</th>
                      <th className="label-caps px-3 py-2 text-left">Description</th>
                      <th className="label-caps w-[380px] px-3 py-2 text-left">Threshold</th>
                      <th className="label-caps w-[260px] px-3 py-2 text-left">If this fails</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checks.map((c) => {
                      const set = draft.checks[c.id];
                      const disabled = !stageOn || !set.enabled;
                      return (
                        <Fragment key={c.id}>
                          <tr className="border-b border-ta-grey-150 align-top last:border-0">
                            <td className="px-4 py-3">
                              <input type="checkbox" className="h-4 w-4 cursor-pointer accent-ta-orange" checked={set.enabled}
                                disabled={!stageOn} onChange={() => setCheck(c.id, { enabled: !set.enabled })} aria-label={`${c.name} on`} />
                            </td>
                            <td className="px-3 py-3 font-medium">
                              {c.name}
                              {c.id === 'c-mandatory' && (
                                <button type="button" onClick={() => setMatrixOpen((o) => !o)} className="mt-1 block text-sm font-medium text-ta-orange hover:underline">
                                  {matrixOpen ? 'Hide' : 'Show'} fields by supplier type
                                </button>
                              )}
                            </td>
                            <td className="px-3 py-3 text-sm text-ta-grey-700">{c.description}</td>
                            <td className={clsx('px-3 py-3', disabled && 'pointer-events-none opacity-60')}>{thresholdCell(c.thresholds)}</td>
                            <td className={clsx('px-3 py-3', disabled && 'pointer-events-none opacity-60')}>
                              <Select value={set.onFail} onChange={(e) => setCheck(c.id, { onFail: e.target.value as ResponseKind })} aria-label={`If ${c.name} fails`}>
                                {RESPONSES.map((r) => <option key={r.kind} value={r.kind}>{r.label}</option>)}
                              </Select>
                              <div className="mt-1 text-caption text-ta-grey-600">{RESPONSES.find((r) => r.kind === set.onFail)?.hint}</div>
                              {set.onFail === 'escalate' && (
                                <div className="mt-2 flex items-center gap-2 text-sm">
                                  <span className="whitespace-nowrap text-ta-grey-700">Only when amount exceeds USD</span>
                                  <input type="number" min={0} step={1000} placeholder="Any amount"
                                    value={set.escalateAbove ?? ''} onChange={(e) => setCheck(c.id, { escalateAbove: e.target.value === '' ? null : Number(e.target.value) })}
                                    className="num w-28 rounded-bar border border-ta-grey-200 bg-white px-2 py-1 text-sm outline-none focus:border-ta-orange" />
                                </div>
                              )}
                            </td>
                          </tr>
                          {c.id === 'c-mandatory' && matrixOpen && (
                            <tr className="border-b border-ta-grey-150 bg-ta-grey-50">
                              <td />
                              <td colSpan={4} className="px-3 py-3">
                                <MandatoryMatrix value={draft.mandatory} disabled={disabled} onChange={(m) => setDraft((d) => ({ ...d, mandatory: m }))} />
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </Panel>
          );
        })}

        <Panel className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-ta-grey-150 px-4 py-3">
            <HeaderBar tier="primary">Approval limits</HeaderBar>
            <span className="text-sm text-ta-grey-700">Apply to every invoice, after the four stages.</span>
          </div>
          <table className="w-full border-collapse text-base">
            <thead>
              <tr className="border-b border-ta-grey-150 bg-ta-grey-50">
                <th className="label-caps w-[272px] px-4 py-2 text-left">Setting</th>
                <th className="label-caps px-3 py-2 text-left">Description</th>
                <th className="label-caps w-[640px] px-3 py-2 text-left">Threshold</th>
              </tr>
            </thead>
            <tbody>
              {APPROVAL_THRESHOLDS.map((k) => (
                <tr key={k} className="border-b border-ta-grey-150 align-top last:border-0">
                  <td className="px-4 py-3 font-medium">{k === 'managerApprovalAbove' ? 'Manager approval' : k === 'touchlessLimit' ? 'Touchless limit' : k === 'ageAmberDays' ? 'Queue ageing: amber' : 'Queue ageing: red'}</td>
                  <td className="px-3 py-3 text-sm text-ta-grey-700">{APPROVAL_TEXT[k]}</td>
                  <td className="px-3 py-3">{thresholdCell([k])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <p className="mt-3 text-sm text-ta-grey-700">
        Last changed by <span className="font-medium text-black">{engineChangedBy}</span> · {fmtDateTime(engineChangedAt)}
      </p>

      {/* Save / Discard: all changes apply together */}
      <div className="fixed bottom-0 left-[16.5rem] right-0 z-30 flex items-center justify-end gap-3 border-t border-ta-grey-150 bg-white px-8 py-3 shadow-float">
        <span className="mr-auto text-sm text-ta-grey-700">
          {dirty
            ? <><span className="font-medium text-black">Unsaved changes.</span> {pendingImpact} open invoice{pendingImpact === 1 ? '' : 's'} would change status.</>
            : 'All changes saved.'}
        </span>
        <Button variant="ghost" disabled={!dirty} onClick={() => setDraft(structuredClone(engine))}>Discard</Button>
        <Button disabled={!dirty} onClick={save}>Save</Button>
      </div>
    </div>
  );
}
