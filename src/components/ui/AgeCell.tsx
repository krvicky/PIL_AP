import { ageDot, fmtDuration } from '../../store/selectors';
import { Dot } from './Chip';

/** Elapsed time with a subtle amber dot over 3 days and a red dot over 7. */
export function AgeCell({ ms, sub }: { ms: number; sub?: string }) {
  const dot = ageDot(ms);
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
