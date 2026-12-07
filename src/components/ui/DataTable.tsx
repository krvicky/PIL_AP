import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
  /** 'shrink' makes the column hug its content so text columns take the spare width. */
  width?: 'shrink';
}

/** Dense data table: light header, hairline dividers, tint hover, sticky header, row chevron when clickable. */
export function DataTable<T>({ columns, rows, rowKey, onRowClick, zebra, keyTable, empty = 'Nothing here.', expanded, rowClassName }: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  zebra?: boolean;
  /** Orange header. Use for one key table only. */
  keyTable?: boolean;
  empty?: ReactNode;
  /** Optional expanded content rendered under a row. */
  expanded?: (row: T) => ReactNode | null;
  /** Extra classes for a row (e.g. a left border marker). */
  rowClassName?: (row: T) => string | undefined;
}) {
  const alignCls = (a?: Column<T>['align']) => (a === 'right' ? 'text-right whitespace-nowrap' : a === 'center' ? 'text-center' : 'text-left');
  // Shrink columns hug their content; headers may still wrap so long labels don't force width.
  const thWidth = (c: Column<T>) => (c.width === 'shrink' ? 'w-px' : undefined);
  const tdWidth = (c: Column<T>) => (c.width === 'shrink' ? 'w-px whitespace-nowrap' : undefined);
  const chevron = !!onRowClick && !expanded;
  const span = columns.length + (chevron ? 1 : 0);
  // overflow-x-auto is a safety net on narrow screens: columns scroll instead of being cut off.
  return (
    <div className="overflow-x-auto rounded-card border border-ta-grey-150 bg-white shadow-card">
      <table className="w-full border-collapse text-base">
        <thead>
          <tr className={keyTable ? 'border-b-2 border-ta-orange bg-ta-tint-2' : 'border-b border-ta-grey-150 bg-ta-grey-50'}>
            {columns.map((c) => (
              <th key={c.key} className={clsx('px-3 py-2.5 text-caption font-semibold uppercase tracking-[0.03em] text-ta-grey-700 first:pl-4', alignCls(c.align) === 'text-right whitespace-nowrap' ? 'text-right' : alignCls(c.align), thWidth(c), c.className)}>
                {c.header}
              </th>
            ))}
            {chevron && <th className="w-px" aria-hidden />}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={span} className="px-4 py-2">{empty}</td>
            </tr>
          )}
          {rows.map((r, i) => {
            const extra = expanded?.(r);
            return (
              <Fragment key={rowKey(r)}>
                <tr
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={clsx(
                    'group border-t border-ta-grey-150 transition-colors hover:bg-ta-tint-2',
                    zebra && i % 2 === 1 ? 'bg-ta-grey-50' : 'bg-white',
                    onRowClick && 'cursor-pointer',
                    rowClassName?.(r),
                  )}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={clsx('px-3 py-2.5 align-middle first:pl-4', alignCls(c.align), tdWidth(c), c.className)}>
                      {c.render(r)}
                    </td>
                  ))}
                  {chevron && (
                    <td className="w-px pr-3 align-middle">
                      <ChevronRight size={18} className="text-ta-grey-400 transition-colors group-hover:text-ta-orange" />
                    </td>
                  )}
                </tr>
                {extra && (
                  <tr className="border-t border-ta-grey-150 bg-ta-grey-50">
                    <td colSpan={span} className="px-6 py-3">{extra}</td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
