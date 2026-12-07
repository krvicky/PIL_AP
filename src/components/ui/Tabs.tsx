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
            '-mb-px flex items-center gap-2 border-b-2 pb-2 pt-1 text-[15px]',
            active === t.key ? 'border-ta-orange font-bold text-black' : 'border-transparent text-ta-grey-700 hover:text-black',
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={clsx('rounded-bar px-1.5 text-[12px]', active === t.key ? 'bg-ta-orange text-white' : 'bg-ta-grey-150 text-black')}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
