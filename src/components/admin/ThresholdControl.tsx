import { THRESHOLDS, type ThresholdKey } from '../../data/engine';

const fmt = (n: number, unit: string) => (unit === 'USD' ? `USD ${n.toLocaleString('en-US')}` : `${n} ${unit}`);

/** A threshold: labelled number input with unit, a slider, the default, and a live impact line. */
export function ThresholdControl({ k, value, onChange, impact, dirty }: {
  k: ThresholdKey; value: number; onChange: (v: number) => void; impact: number; dirty: boolean;
}) {
  const m = THRESHOLDS[k];
  return (
    <div className="mb-3 last:mb-0">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-medium" htmlFor={`t-${k}`}>{m.label}</label>
        <span className="text-caption text-ta-grey-600">Default: {fmt(m.default, m.unit)}</span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <input id={`t-${k}`} type="number" min={m.min} max={m.max} step={m.step} value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="num w-28 rounded-bar border border-ta-grey-200 bg-white px-2 py-1 text-sm outline-none focus:border-ta-orange" />
        <span className="w-24 shrink-0 text-caption text-ta-grey-700">{m.unit}</span>
        <input type="range" min={m.min} max={m.max} step={m.step} value={value} onChange={(e) => onChange(Number(e.target.value))}
          className="min-w-0 flex-1 accent-ta-orange" aria-label={`${m.label} slider`} />
      </div>
      <div className={`mt-0.5 text-caption ${dirty && impact ? 'font-medium text-ta-orange-deep' : 'text-ta-grey-600'}`}>
        {dirty ? `${impact} open invoice${impact === 1 ? '' : 's'} would change status` : 'Saved'}
      </div>
    </div>
  );
}
