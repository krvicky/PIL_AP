import clsx from 'clsx';
import { Fragment, type ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
}

/** Guide §4.6 table: charcoal header, #D9D9D9 dividers, #FEF5EC hover, optional zebra. */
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
  return (
    <div className="overflow-hidden rounded-card border border-ta-grey-150 bg-white shadow-card">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className={keyTable ? 'border-b-2 border-ta-orange bg-ta-tint-2' : 'border-b border-ta-grey-150 bg-ta-grey-50'}>
            {columns.map((c) => (
              <th key={c.key} className={clsx('px-4 py-2.5 text-caption font-semibold uppercase tracking-[0.04em] text-ta-grey-700', alignCls(c.align), c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-8 text-center text-ta-grey-600">{empty}</td>
            </tr>
          )}
          {rows.map((r, i) => {
            const extra = expanded?.(r);
            return (
              <Fragment key={rowKey(r)}>
                <tr
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={clsx(
                    'border-t border-ta-grey-150 transition-colors hover:bg-ta-tint-2',
                    zebra && i % 2 === 1 ? 'bg-ta-grey-50' : 'bg-white',
                    onRowClick && 'cursor-pointer',
                    rowClassName?.(r),
                  )}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={clsx('px-4 py-3 align-middle', alignCls(c.align), c.className)}>
                      {c.render(r)}
                    </td>
                  ))}
                </tr>
                {extra && (
                  <tr className="border-t border-ta-grey-150 bg-ta-grey-50">
                    <td colSpan={columns.length} className="px-6 py-3">{extra}</td>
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
