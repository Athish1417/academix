import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { Field, SelectInput, humanizeEnum } from '@/modules/academics/form-kit';
import { useFinanceEnums } from '@/modules/academics/lookups';
import { useCreatePayment } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { PaymentMethod } from '@/types/api';

const schema = z.object({
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  method: z.string().min(1, 'Method is required'),
  reference: z.string().max(120).optional(),
});

type FormValues = z.infer<typeof schema>;

export function PaymentFormDialog({
  assignmentId,
  open,
  onOpenChange,
  onPaid,
}: {
  assignmentId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPaid: (paymentId: string) => void;
}) {
  const createMut = useCreatePayment();
  const enums = useFinanceEnums();

  const methodOptions = useMemo(
    () =>
      (enums.data?.payment_methods ?? []).map((m) => ({
        value: m,
        label: humanizeEnum(m),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({ amount: 0, method: 'cash', reference: '' }),
    [],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });

  useEffect(() => {
    if (open) reset(defaultValues);
  }, [open, defaultValues, reset]);

  const onSubmit = handleSubmit((values) => {
    createMut.mutate(
      {
        student_fee_assignment_id: assignmentId,
        amount: values.amount,
        method: values.method as PaymentMethod,
        reference: values.reference || undefined,
      },
      {
        onSuccess: (payment) => {
          toast.success('Payment recorded');
          onOpenChange(false);
          onPaid(payment.id);
        },
        onError: (err) =>
          toast.error('Could not record payment', {
            description: getErrorMessage(err),
          }),
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            Log a payment against this fee assignment.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Amount" htmlFor="amount" error={errors.amount?.message}>
            <Input
              id="amount"
              type="number"
              min={0}
              step="0.01"
              invalid={!!errors.amount}
              {...register('amount')}
            />
          </Field>

          <Field label="Method" error={errors.method?.message}>
            <Controller
              control={control}
              name="method"
              render={({ field }) => (
                <SelectInput
                  value={field.value}
                  onChange={field.onChange}
                  options={methodOptions}
                  placeholder="Select a method…"
                />
              )}
            />
          </Field>

          <Field
            label="Reference"
            htmlFor="reference"
            hint="Optional transaction / cheque reference."
          >
            <Input
              id="reference"
              placeholder="Optional"
              {...register('reference')}
            />
          </Field>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createMut.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={createMut.isPending} className="min-w-28">
              Record payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
