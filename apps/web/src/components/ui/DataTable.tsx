import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Skeleton } from './Feedback';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string | number;
  loading?: boolean;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  /** Kichik ekranlar uchun kartochka ko'rinishi */
  mobileCard?: (row: T) => ReactNode;
  skeletonRows?: number;
  className?: string;
}

const alignCls = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

export function DataTable<T>({ columns, rows, rowKey, loading, onRowClick, empty, mobileCard, skeletonRows = 6, className }: DataTableProps<T>) {
  const showSkeleton = loading && !rows;
  const isEmpty = !showSkeleton && rows?.length === 0;

  return (
    <div className={cn('overflow-hidden', className)}>
      {isEmpty ? (
        empty
      ) : (
        <>
          <div className={cn('overflow-x-auto', mobileCard && 'hidden md:block')}>
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line">
                  {columns.map((c) => (
                    <th key={c.key} scope="col" className={cn('px-5 py-3 text-[11px] font-bold tracking-wider whitespace-nowrap text-subtle uppercase', alignCls[c.align ?? 'left'], c.className)}>
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className={cn('transition-opacity', loading && rows && 'opacity-60')}>
                {showSkeleton
                  ? Array.from({ length: skeletonRows }, (_, i) => (
                      <tr key={i} className="border-b border-line/70 last:border-0">
                        {columns.map((c) => (
                          <td key={c.key} className="px-5 py-4">
                            <Skeleton className="h-4 w-full max-w-36" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : rows!.map((row, i) => (
                      <motion.tr
                        key={rowKey(row)}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: Math.min(i * 0.025, 0.3) }}
                        onClick={onRowClick ? () => onRowClick(row) : undefined}
                        className={cn('group border-b border-line/70 transition-colors last:border-0', onRowClick && 'cursor-pointer hover:bg-surface-2')}
                      >
                        {columns.map((c) => (
                          <td key={c.key} className={cn('px-5 py-3.5 align-middle', alignCls[c.align ?? 'left'], c.className)}>
                            {c.cell(row)}
                          </td>
                        ))}
                      </motion.tr>
                    ))}
              </tbody>
            </table>
          </div>
          {mobileCard && (
            <div className={cn('divide-y divide-line md:hidden', loading && rows && 'opacity-60')}>
              {showSkeleton
                ? Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="flex items-center gap-3 p-4">
                      <Skeleton className="size-10 rounded-xl" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-3 w-1/3" />
                      </div>
                    </div>
                  ))
                : rows!.map((row, i) => (
                    <motion.div
                      key={rowKey(row)}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(i * 0.03, 0.3) }}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={cn('p-4', onRowClick && 'cursor-pointer active:bg-surface-2')}
                    >
                      {mobileCard(row)}
                    </motion.div>
                  ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
  className?: string;
}

export function Pagination({ page, pageSize, total, onChange, className }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  const nums: (number | '…')[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - page) <= 1) nums.push(p);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }

  const btn = 'grid size-8 place-items-center rounded-lg text-[13px] font-semibold transition disabled:opacity-40 disabled:pointer-events-none';
  return (
    <div className={cn('flex flex-col items-center justify-between gap-3 border-t border-line px-5 py-3.5 sm:flex-row', className)}>
      <p className="text-[13px] text-muted">
        <span className="font-semibold text-ink tabular-nums">
          {from}–{to}
        </span>{' '}
        / {total} ta
      </p>
      {pages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Sahifalar">
          <button type="button" className={cn(btn, 'text-muted hover:bg-surface-3')} onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Oldingi">
            <ChevronLeft className="size-4" />
          </button>
          {nums.map((n, i) =>
            n === '…' ? (
              <span key={`e${i}`} className="w-6 text-center text-subtle">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => onChange(n)}
                aria-current={n === page ? 'page' : undefined}
                className={cn(btn, n === page ? 'bg-brand-gradient text-white shadow-sm' : 'text-muted hover:bg-surface-3 hover:text-ink')}
              >
                {n}
              </button>
            ),
          )}
          <button type="button" className={cn(btn, 'text-muted hover:bg-surface-3')} onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Keyingi">
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
