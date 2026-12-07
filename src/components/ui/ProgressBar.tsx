import clsx from 'clsx';

export interface Segment {
  pct: number;
  className: string;
  label?: string;
}

/** Stacked horizontal bar on a #EBEBEB track. */
export function ProgressBar({ segments, className, height = 8 }: { segments: Segment[]; className?: string; height?: number }) {
  return (
    <div className={clsx('flex w-full overflow-hidden rounded-full bg-ta-grey-150', className)} style={{ height }}>
      {segments.map((s, i) => (
        <div key={i} title={s.label} className={s.className} style={{ width: `${Math.max(0, Math.min(100, s.pct))}%` }} />
      ))}
    </div>
  );
}
