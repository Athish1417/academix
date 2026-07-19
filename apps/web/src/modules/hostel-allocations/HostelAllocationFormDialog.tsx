import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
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
import { useStudentOptions } from '@/modules/academics/lookups';
import { getPage } from '@/services/api';
import { useCreateHostelAllocation } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { HostelBed } from '@/types/api';

const schema = z.object({
  student_id: z.string().min(1, 'Student is required'),
  hostel_bed_id: z.string().min(1, 'Bed is required'),
  allocated_date: z.string().optional(),
  fee_amount: z.coerce.number().min(0).optional(),
});

type FormValues = z.infer<typeof schema>;

export function HostelAllocationFormDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const createMut = useCreateHostelAllocation();
  const students = useStudentOptions();

  const beds = useQuery({
    queryKey: ['lookup', 'hostel-beds'],
    queryFn: () =>
      getPage<HostelBed>('/hostel-beds', {
        params: { page: 1, page_size: 100, sort: 'bed_number' },
      }).then((p) => p.items),
    staleTime: 60_000,
  });

  const studentOptions = useMemo(
    () =>
      (students.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.full_name} (${s.admission_number})`,
      })),
    [students.data],
  );

  const bedOptions = useMemo(
    () =>
      (beds.data ?? [])
        .filter((b) => b.status === 'available')
        .map((b) => ({
          value: b.id,
          label: `${b.bed_number}`,
        })),
    [beds.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      student_id: '',
      hostel_bed_id: '',
      allocated_date: '',
      fee_amount: undefined,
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

  const pending = createMut.isPending;

  const onSubmit = handleSubmit((values) => {
    const body = {
      student_id: values.student_id,
      hostel_bed_id: values.hostel_bed_id,
      allocated_date: values.allocated_date || null,
      fee_amount: values.fee_amount ?? null,
    };
    createMut.mutate(body, {
      onSuccess: () => {
        toast.success('Allocation created');
        onOpenChange(false);
      },
      onError: (err) =>
        toast.error('Allocation failed', {
          description: getErrorMessage(err),
        }),
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New allocation</DialogTitle>
          <DialogDescription>
            Assign a student to an available hostel bed.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Student" error={errors.student_id?.message}>
            <Controller
              control={control}
              name="student_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={studentOptions}
                  placeholder="Select a student…"
                />
              )}
            />
          </Field>

          <Field label="Bed" error={errors.hostel_bed_id?.message}>
            <Controller
              control={control}
              name="hostel_bed_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={bedOptions}
                  placeholder="Select an available bed…"
                />
              )}
            />
          </Field>

          <Field
            label="Allocated date"
            htmlFor="allocated_date"
            error={errors.allocated_date?.message}
          >
            <Input
              id="allocated_date"
              type="date"
              invalid={!!errors.allocated_date}
              {...register('allocated_date')}
            />
          </Field>

          <Field
            label="Fee amount"
            htmlFor="fee_amount"
            hint="Creates a linked fee assignment"
            error={errors.fee_amount?.message}
          >
            <Input
              id="fee_amount"
              type="number"
              min={0}
              step="0.01"
              placeholder="Optional"
              invalid={!!errors.fee_amount}
              {...register('fee_amount')}
            />
          </Field>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending} className="min-w-28">
              Create allocation
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
