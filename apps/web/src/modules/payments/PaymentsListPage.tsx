import { useMemo, useState } from 'react';
import { CreditCard, MoreHorizontal, Receipt as ReceiptIcon } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTable, type Column } from '@/components/DataTable';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { ReceiptDialog } from '@/modules/student-fees/ReceiptDialog';
import { usePayments } from './hooks';
import { formatCurrency, formatDate } from '@/utils/format';
import type {
  FeePayment,
  FeePaymentListParams,
  PaymentStatus,
} from '@/types/api';

function paymentBadge(status: PaymentStatus): BadgeProps['variant'] {
  switch (status) {
    case 'completed':
      return 'success';
    case 'refunded':
      return 'destructive';
    default:
      return 'warning';
  }
}

export function PaymentsListPage() {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('-payment_date');
  const [receiptId, setReceiptId] = useState<string | null>(null);

  const params = useMemo<FeePaymentListParams>(
    () => ({ page, page_size: 10, sort }),
    [page, sort],
  );

  const { data, isLoading, isFetching } = usePayments(params);

  const columns: Column<FeePayment>[] = [
    {
      id: 'receipt_number',
      header: 'Receipt',
      sortKey: 'receipt_number',
      cell: (p) => (
        <span className="font-medium text-foreground">{p.receipt_number}</span>
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      cell: (p) => (
        <span className="text-sm font-medium text-foreground">
          {formatCurrency(p.amount)}
        </span>
      ),
    },
    {
      id: 'method',
      header: 'Method',
      cell: (p) => <Badge variant="outline">{humanizeEnum(p.method)}</Badge>,
    },
    {
      id: 'payment_date',
      header: 'Date',
      sortKey: 'payment_date',
      cell: (p) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(p.payment_date)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (p) => (
        <Badge variant={paymentBadge(p.status)}>{humanizeEnum(p.status)}</Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (p) => (
        <div onClick={(e) => e.stopPropagation()} className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => setReceiptId(p.id)}>
                <ReceiptIcon />
                View receipt
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Payments"
        description="Browse recorded fee payments and print receipts."
      />

      <DataTable
        columns={columns}
        data={data?.items ?? []}
        loading={isLoading || (isFetching && !data)}
        meta={data?.meta}
        sort={sort}
        onSortChange={(s) => {
          setSort(s);
          setPage(1);
        }}
        onPageChange={setPage}
        rowKey={(p) => p.id}
        onRowClick={(p) => setReceiptId(p.id)}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={CreditCard}
            title="No payments yet"
            description="Payments recorded against fee assignments appear here."
          />
        }
      />

      <ReceiptDialog
        paymentId={receiptId}
        open={!!receiptId}
        onOpenChange={(o) => !o && setReceiptId(null)}
      />
    </div>
  );
}
