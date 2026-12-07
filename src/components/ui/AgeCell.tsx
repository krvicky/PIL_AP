import { ageDot, fmtDuration } from '../../store/selectors';
import { useStore } from '../../store/useStore';
import { Dot } from './Chip';

/** Elapsed time with a subtle amber / red dot after the ageing thresholds in the Validation engine. */
export function AgeCell({ ms, sub }: { ms: number; sub?: string }) {
  const t = useStore((s) => s.engine.thresholds);
  const dot = ageDot(ms, t.ageAmberDays, t.ageRedDays);
  return (
    <span className="inline-flex flex-col">
      <span className="num inline-flex items-center gap-1.5 whitespace-nowrap text-sm">
        {dot ? <Dot className={dot} /> : <span className="inline-block h-2 w-2" />}
        {fmtDuration(ms)}
      </span>
      {sub && <span className="pl-3.5 text-caption text-ta-grey-600">{sub}</span>}
    </span>
  );
}
