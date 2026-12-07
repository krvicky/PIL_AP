import clsx from 'clsx';

export interface TabDef<K extends string> {
  key: K;
  label: string;
  count?: number;
}

/** Underline tabs; active tab is orange. */
export function Tabs<K extends string>({ tabs, active, onChange }: { tabs: TabDef<K>[]; active: K; onChange: (k: K) => void }) {
  return (
    <div className="flex gap-6 border-b border-ta-grey-200">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={clsx(
            '-mb-px flex items-center gap-2 border-b-2 pb-2.5 pt-1 text-base font-medium transition-colors',
            active === t.key ? 'border-ta-orange text-black' : 'border-transparent text-ta-grey-700 hover:text-black',
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={clsx('num rounded-full px-2 text-caption font-medium', active === t.key ? 'bg-ta-tint text-ta-brown' : 'bg-ta-grey-150 text-ta-grey-700')}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
