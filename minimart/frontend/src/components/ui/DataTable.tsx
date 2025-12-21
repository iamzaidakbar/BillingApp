import { useState, useMemo, ReactNode } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

export type SortDirection = 'asc' | 'desc' | null;
export type Alignment = 'left' | 'right' | 'center';

export interface Column<T> {
  key: string;
  header: string | ReactNode;
  accessor?: (row: T) => any;
  render?: (row: T, index: number) => ReactNode;
  sortable?: boolean;
  align?: Alignment;
  className?: string;
  headerClassName?: string;
  cellClassName?: string;
  // Responsive visibility
  hideOn?: 'sm' | 'md' | 'lg' | 'xl';
  showOn?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (row: T, index: number) => string;
  loading?: boolean;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  onRowClick?: (row: T, index: number) => void;
  rowClassName?: (row: T, index: number) => string;
  // Sorting
  defaultSort?: { key: string; direction: SortDirection };
  onSortChange?: (key: string, direction: SortDirection) => void;
  // Pagination (optional)
  pagination?: {
    page: number;
    limit: number;
    total: number;
    onPageChange: (page: number) => void;
    onLimitChange: (limit: number) => void;
  };
  // Table wrapper
  className?: string;
  maxHeight?: string;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  keyExtractor,
  loading = false,
  emptyMessage = 'No data found',
  emptyIcon,
  onRowClick,
  rowClassName,
  defaultSort,
  onSortChange,
  pagination,
  className = '',
  maxHeight = 'calc(100vh - 300px)',
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(defaultSort?.key || null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(defaultSort?.direction || null);

  // Handle sorting
  const handleSort = (key: string) => {
    const column = columns.find((col) => col.key === key);
    if (!column || column.sortable === false) return;

    let newDirection: SortDirection;
    if (sortKey === key) {
      if (sortDirection === 'asc') {
        newDirection = 'desc';
      } else if (sortDirection === 'desc') {
        newDirection = null;
      } else {
        newDirection = 'asc';
      }
    } else {
      newDirection = 'asc';
    }

    setSortKey(newDirection ? key : null);
    setSortDirection(newDirection);

    if (onSortChange) {
      onSortChange(newDirection ? key : '', newDirection);
    }
  };

  // Sort data
  const sortedData = useMemo(() => {
    if (!sortKey || !sortDirection) return data;

    const column = columns.find((col) => col.key === sortKey);
    if (!column) return data;

    return [...data].sort((a, b) => {
      const aValue = column.accessor ? column.accessor(a) : a[sortKey];
      const bValue = column.accessor ? column.accessor(b) : b[sortKey];

      // Handle null/undefined
      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      // Compare values
      let comparison = 0;
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue;
      } else if (aValue instanceof Date && bValue instanceof Date) {
        comparison = aValue.getTime() - bValue.getTime();
      } else {
        comparison = String(aValue).localeCompare(String(bValue));
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [data, sortKey, sortDirection, columns]);

  // Get alignment classes
  const getAlignmentClass = (align?: Alignment): string => {
    switch (align) {
      case 'right':
        return 'text-right';
      case 'center':
        return 'text-center';
      default:
        return 'text-left';
    }
  };

  // Get responsive visibility classes
  const getResponsiveClass = (column: Column<T>): string => {
    if (column.hideOn) {
      return `hidden ${column.hideOn}:table-cell`;
    }
    if (column.showOn) {
      return `hidden ${column.showOn}:table-cell`;
    }
    return '';
  };

  // Render sort icon
  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (sortKey !== columnKey) {
      return <ArrowUpDown className="w-3 h-3 ml-1 text-slate-500" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3 h-3 ml-1 text-emerald-400" />
    ) : (
      <ArrowDown className="w-3 h-3 ml-1 text-emerald-400" />
    );
  };

  if (loading) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
        <div className="p-8 text-center">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (sortedData.length === 0) {
    return (
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
        <div className="flex flex-col items-center justify-center text-slate-400">
          {emptyIcon}
          <p className="text-lg font-medium mb-1 mt-4">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden ${className}`}>
      <div className="overflow-x-auto" style={{ maxHeight }}>
        <div className="overflow-y-auto" style={{ maxHeight }}>
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-900 z-10">
              <tr className="border-b border-slate-800">
                {columns.map((column) => {
                  const isSortable = column.sortable !== false;
                  const alignClass = getAlignmentClass(column.align);
                  const responsiveClass = getResponsiveClass(column);
                  const headerClasses = `px-4 py-3 sm:px-6 sm:py-4 font-medium text-slate-400 whitespace-nowrap ${alignClass} ${responsiveClass} ${column.headerClassName || ''}`;

                  return (
                    <th key={column.key} className={headerClasses}>
                      {isSortable ? (
                        <button
                          onClick={() => handleSort(column.key)}
                          className="flex items-center hover:text-slate-300 transition-colors w-full"
                          style={{ justifyContent: column.align === 'right' ? 'flex-end' : column.align === 'center' ? 'center' : 'flex-start' }}
                        >
                          {column.header}
                          <SortIcon columnKey={column.key} />
                        </button>
                      ) : (
                        column.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sortedData.map((row, index) => {
                const rowKey = keyExtractor(row, index);
                const customRowClass = rowClassName ? rowClassName(row, index) : '';
                const baseRowClass = 'border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors';
                const clickableClass = onRowClick ? 'cursor-pointer' : '';

                return (
                  <tr
                    key={rowKey}
                    className={`${baseRowClass} ${clickableClass} ${customRowClass}`}
                    onClick={() => onRowClick?.(row, index)}
                  >
                    {columns.map((column) => {
                      const alignClass = getAlignmentClass(column.align);
                      const responsiveClass = getResponsiveClass(column);
                      const cellClasses = `px-4 py-3 sm:px-6 sm:py-4 whitespace-nowrap ${alignClass} ${responsiveClass} ${column.cellClassName || ''}`;

                      return (
                        <td key={column.key} className={cellClasses}>
                          {column.render
                            ? column.render(row, index)
                            : column.accessor
                            ? column.accessor(row)
                            : row[column.key]}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Footer */}
      {pagination && pagination.total > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 px-4 py-4 border-t border-slate-800 bg-slate-900/50">
          <div className="text-sm text-slate-400">
            Showing <span className="font-medium text-white">{(pagination.page - 1) * pagination.limit + 1}</span> to{' '}
            <span className="font-medium text-white">
              {Math.min(pagination.page * pagination.limit, pagination.total)}
            </span>{' '}
            of <span className="font-medium text-white">{pagination.total}</span> entries
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">Rows per page:</span>
              <select
                value={pagination.limit}
                onChange={(e) => {
                  pagination.onLimitChange(Number(e.target.value));
                  pagination.onPageChange(1);
                }}
                className="px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => pagination.onPageChange(Math.max(1, pagination.page - 1))}
                disabled={pagination.page === 1}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-sm text-slate-400 min-w-[80px] text-center">
                Page {pagination.page} of {Math.ceil(pagination.total / pagination.limit)}
              </span>
              <button
                onClick={() =>
                  pagination.onPageChange(Math.min(Math.ceil(pagination.total / pagination.limit), pagination.page + 1))
                }
                disabled={pagination.page >= Math.ceil(pagination.total / pagination.limit)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
