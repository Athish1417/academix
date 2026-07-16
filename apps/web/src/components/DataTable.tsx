import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import type { PageMeta } from '@/types/api';
import { cn } from '@/utils/cn';

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /** API sort field. Presence makes the header interactive. */
  sortKey?: string;
  className?: string;
  headClassName?: string;
  align?: 'left' | 'right' | 'center';
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  meta?: PageMeta;
  sort?: string;
  onSortChange?: (sort: string | undefined) => void;
  onPageChange?: (page: number) => void;
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  empty?: React.ReactNode;
  skeletonRows?: number;
}

function nextSort(current: string | undefined, key: string): string | undefined {
  if (current === key) return `-${key}`; // asc -> desc
  if (current === `-${key}`) return undefined; // desc -> unsorted
  return key; // unsorted -> asc
}

export function DataTable<T>({
  columns,
  data,
  loading = false,
  meta,
  sort,
  onSortChange,
  onPageChange,
  rowKey,
  onRowClick,
  empty,
  skeletonRows = 8,
}: DataTableProps<T>) {
  const alignClass = (a?: Column<T>['align']) =>
    a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left';

  const showEmpty = !loading && data.length === 0;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => {
              const active = sort === col.sortKey || sort === `-${col.sortKey}`;
              const desc = sort === `-${col.sortKey}`;
              return (
                <TableHead
                  key={col.id}
                  className={cn(alignClass(col.align), col.headClassName)}
                >
                  {col.sortKey && onSortChange ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(nextSort(sort, col.sortKey!))}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded transition-colors hover:text-foreground',
                        active && 'text-foreground',
                        col.align === 'right' && 'flex-row-reverse',
                      )}
                    >
                      {col.header}
                      {active ? (
                        desc ? (
                          <ArrowDown className="size-3.5" />
                        ) : (
                          <ArrowUp className="size-3.5" />
                        )
                      ) : (
                        <ChevronsUpDown className="size-3.5 opacity-50" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading &&
            Array.from({ length: skeletonRows }).map((_, i) => (
              <TableRow key={`sk-${i}`} className="hover:bg-transparent">
                {columns.map((col) => (
                  <TableCell key={col.id} className={alignClass(col.align)}>
                    <Skeleton
                      className={cn(
                        'h-4',
                        col.align === 'right' ? 'ml-auto w-12' : 'w-24',
                      )}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}

          {!loading &&
            data.map((row, i) => (
              <motion.tr
                key={rowKey(row)}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: Math.min(i * 0.025, 0.3) }}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'border-b border-border/70 transition-colors hover:bg-muted/50',
                  onRowClick && 'cursor-pointer',
                )}
              >
                {columns.map((col) => (
                  <TableCell
                    key={col.id}
                    className={cn(alignClass(col.align), col.className)}
                  >
                    {col.cell(row)}
                  </TableCell>
                ))}
              </motion.tr>
            ))}
        </TableBody>
      </Table>

      {showEmpty && <div className="p-6">{empty}</div>}

      {meta && meta.total > 0 && (
        <TablePagination meta={meta} onPageChange={onPageChange} loading={loading} />
      )}
    </div>
  );
}

function TablePagination({
  meta,
  onPageChange,
  loading,
}: {
  meta: PageMeta;
  onPageChange?: (page: number) => void;
  loading?: boolean;
}) {
  const from = (meta.page - 1) * meta.page_size + 1;
  const to = Math.min(meta.page * meta.page_size, meta.total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row">
      <p className="text-xs text-muted-foreground">
        Showing <span className="font-medium text-foreground">{from}</span>–
        <span className="font-medium text-foreground">{to}</span> of{' '}
        <span className="font-medium text-foreground">{meta.total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={loading || meta.page <= 1}
          onClick={() => onPageChange?.(meta.page - 1)}
        >
          <ChevronLeft className="size-4" />
          Prev
        </Button>
        <span className="px-2 text-xs text-muted-foreground">
          Page {meta.page} of {Math.max(meta.total_pages, 1)}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={loading || meta.page >= meta.total_pages}
          onClick={() => onPageChange?.(meta.page + 1)}
        >
          Next
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
