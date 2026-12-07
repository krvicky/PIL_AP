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
export function DataTable<T>({ columns, rows, rowKey, onRowClick, zebra, keyTable, empty = 'Nothing here.', expanded }: {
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
}) {
  const alignCls = (a?: Column<T>['align']) => (a === 'right' ? 'text-right whitespace-nowrap' : a === 'center' ? 'text-center' : 'text-left');
  return (
    <div className="overflow-hidden rounded-card border border-ta-grey-200">
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr className={keyTable ? 'bg-ta-orange' : 'bg-ta-charcoal'}>
            {columns.map((c) => (
              <th key={c.key} className={clsx('px-3 py-2 font-bold text-white', alignCls(c.align), c.className)}>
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
                    'border-t border-ta-grey-200 hover:bg-ta-tint-2',
                    zebra && i % 2 === 1 ? 'bg-ta-grey-50' : 'bg-white',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={clsx('px-3 py-2 align-middle', alignCls(c.align), c.className)}>
                      {c.render(r)}
                    </td>
                  ))}
                </tr>
                {extra && (
                  <tr className="border-t border-ta-grey-200 bg-ta-grey-50">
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
