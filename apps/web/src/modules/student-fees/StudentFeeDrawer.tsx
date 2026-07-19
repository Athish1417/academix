import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { CreditCard } from 'lucide-react';
import { DrawerContent } from '@/components/ui/drawer';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useStudentFee } from './hooks';
import { PaymentFormDialog } from './PaymentFormDialog';
import { ReceiptDialog } from './ReceiptDialog';
import { formatCurrency, formatDate } from '@/utils/format';
import type { FeeAssignmentStatus, InstallmentStatus } from '@/types/api';

function assignmentBadge(status: FeeAssignmentStatus): BadgeProps['variant'] {
  switch (status) {
    case 'paid':
      return 'success';
    case 'partial':
      return 'info';
    case 'overdue':
      return 'destructive';
    case 'cancelled':
      return 'secondary';
    default:
      return 'warning';
  }
}

function installmentBadge(status: InstallmentStatus): BadgeProps['variant'] {
  switch (status) {
    case 'paid':
      return 'success';
    case 'partial':
      return 'info';
    case 'overdue':
      return 'destructive';
    default:
      return 'outline';
  }
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-base font-semibold text-foreground">{value}</p>
    </div>
  );
}

export function StudentFeeDrawer({
  assignmentId,
  open,
  onOpenChange,
  canPay,
}: {
  assignmentId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canPay: boolean;
}) {
  const query = useStudentFee(open ? (assignmentId ?? undefined) : undefined);
  const assignment = query.data ?? null;

  const [payOpen, setPayOpen] = useState(false);
  const [receiptId, setReceiptId] = useState<string | null>(null);

  return (
    <>
      <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DrawerContent side="right" aria-describedby={undefined} className="p-0">
          {!assignment ? (
            <div className="space-y-4 p-6">
              <DialogPrimitive.Title className="sr-only">
                Fee assignment
              </DialogPrimitive.Title>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : (
            <div className="flex h-full flex-col">
              <div className="border-b border-border p-6">
                <DialogPrimitive.Title className="truncate text-xl font-semibold">
                  {assignment.student?.full_name ?? 'Student'}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="truncate text-sm text-muted-foreground">
                  {assignment.fee_structure?.name ?? 'Custom assignment'}
                </DialogPrimitive.Description>
                <div className="mt-2">
                  <Badge variant={assignmentBadge(assignment.status)}>
                    {humanizeEnum(assignment.status)}
                  </Badge>
                </div>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto p-6">
                <div className="grid grid-cols-2 gap-3">
                  <SummaryTile
                    label="Net amount"
                    value={formatCurrency(assignment.net_amount)}
                  />
                  <SummaryTile
                    label="Paid"
                    value={formatCurrency(assignment.amount_paid)}
                  />
                  <SummaryTile
                    label="Balance"
                    value={formatCurrency(assignment.balance)}
                  />
                  <SummaryTile
                    label="Fine"
                    value={formatCurrency(assignment.fine)}
                  />
                </div>

                {canPay && assignment.status !== 'cancelled' && (
                  <Button
                    className="w-full"
                    variant="gradient"
                    onClick={() => setPayOpen(true)}
                  >
                    <CreditCard className="size-4" />
                    Record payment
                  </Button>
                )}

                <Separator />

                <section>
                  <h4 className="mb-3 text-sm font-semibold">
                    Installments ({assignment.installments.length})
                  </h4>
                  {assignment.installments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No installments for this assignment.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {assignment.installments.map((inst) => (
                        <div
                          key={inst.id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {inst.label ?? 'Installment'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Due {formatDate(inst.due_date)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              {formatCurrency(inst.amount)}
                            </span>
                            <Badge variant={installmentBadge(inst.status)}>
                              {humanizeEnum(inst.status)}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </DrawerContent>
      </DialogPrimitive.Root>

      {assignmentId && (
        <PaymentFormDialog
          assignmentId={assignmentId}
          open={payOpen}
          onOpenChange={setPayOpen}
          onPaid={(paymentId) => setReceiptId(paymentId)}
        />
      )}
      <ReceiptDialog
        paymentId={receiptId}
        open={!!receiptId}
        onOpenChange={(o) => !o && setReceiptId(null)}
      />
    </>
  );
}
