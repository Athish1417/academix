import { Printer } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useReceipt } from './hooks';
import { formatCurrency, formatDate } from '@/utils/format';

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}

export function ReceiptDialog({
  paymentId,
  open,
  onOpenChange,
}: {
  paymentId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: receipt, isLoading } = useReceipt(
    open ? (paymentId ?? undefined) : undefined,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Payment receipt</DialogTitle>
          <DialogDescription>
            {receipt
              ? `Receipt ${receipt.receipt_number}`
              : 'Loading receipt…'}
          </DialogDescription>
        </DialogHeader>

        {isLoading || !receipt ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 border-b border-border pb-3 text-center">
              <p className="text-lg font-semibold">Fee Receipt</p>
              <p className="text-xs text-muted-foreground">
                {receipt.receipt_number}
              </p>
            </div>
            <div className="divide-y divide-border/60">
              <ReceiptRow label="Student" value={receipt.student_name} />
              <ReceiptRow
                label="Admission no."
                value={receipt.student_admission_number}
              />
              <ReceiptRow
                label="Date"
                value={formatDate(receipt.payment_date)}
              />
              <ReceiptRow label="Method" value={humanizeEnum(receipt.method)} />
              <ReceiptRow
                label="Amount paid"
                value={formatCurrency(receipt.amount)}
              />
              <ReceiptRow
                label="Assignment net"
                value={formatCurrency(receipt.assignment_net)}
              />
              <ReceiptRow
                label="Total paid"
                value={formatCurrency(receipt.assignment_paid)}
              />
              <ReceiptRow
                label="Balance"
                value={formatCurrency(receipt.assignment_balance)}
              />
              {receipt.notes && (
                <ReceiptRow label="Notes" value={receipt.notes} />
              )}
            </div>
          </div>
        )}

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            type="button"
            onClick={() => window.print()}
            disabled={!receipt}
          >
            <Printer className="size-4" />
            Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
