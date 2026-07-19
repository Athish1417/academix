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
import { Field, SelectInput } from '@/modules/academics/form-kit';
import {
  useStudentOptions,
  useFeeStructureOptions,
  useConcessionOptions,
} from '@/modules/academics/lookups';
import { useCreateStudentFee } from './hooks';
import { getErrorMessage } from '@/utils/guards';

const schema = z.object({
  student_id: z.string().min(1, 'Student is required'),
  fee_structure_id: z.string().optional(),
  concession_id: z.string().optional(),
  total_amount: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function AssignmentFormDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const createMut = useCreateStudentFee();
  const students = useStudentOptions();
  const structures = useFeeStructureOptions();
  const concessions = useConcessionOptions();

  const studentOptions = useMemo(
    () =>
      (students.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.full_name} (${s.admission_number})`,
      })),
    [students.data],
  );
  const structureOptions = useMemo(
    () =>
      (structures.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.name} (${s.code})`,
      })),
    [structures.data],
  );
  const concessionOptions = useMemo(
    () =>
      (concessions.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    [concessions.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      student_id: '',
      fee_structure_id: '',
      concession_id: '',
      total_amount: '',
    }),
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
    const body = {
      student_id: values.student_id,
      fee_structure_id: values.fee_structure_id || null,
      concession_id: values.concession_id || null,
      total_amount: values.total_amount ? Number(values.total_amount) : undefined,
    };
    createMut.mutate(body, {
      onSuccess: () => {
        toast.success('Fee assigned');
        onOpenChange(false);
      },
      onError: (err) =>
        toast.error('Could not assign fee', {
          description: getErrorMessage(err),
        }),
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New assignment</DialogTitle>
          <DialogDescription>
            Assign a fee structure to a student, optionally with a concession.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Student" error={errors.student_id?.message}>
            <Controller
              control={control}
              name="student_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value}
                  onChange={field.onChange}
                  options={studentOptions}
                  placeholder="Select a student…"
                />
              )}
            />
          </Field>

          <Field label="Fee structure" hint="Optional — leave blank for a custom amount.">
            <Controller
              control={control}
              name="fee_structure_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={structureOptions}
                  emptyLabel="No structure"
                  placeholder="Select a structure…"
                />
              )}
            />
          </Field>

          <Field label="Concession" hint="Optional discount to apply.">
            <Controller
              control={control}
              name="concession_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={concessionOptions}
                  emptyLabel="No concession"
                  placeholder="Select a concession…"
                />
              )}
            />
          </Field>

          <Field
            label="Total amount"
            htmlFor="total_amount"
            hint="Optional override when no structure is selected."
          >
            <Input
              id="total_amount"
              type="number"
              min={0}
              step="0.01"
              placeholder="Auto from structure"
              {...register('total_amount')}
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
              Assign fee
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
