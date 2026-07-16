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
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toaster';
import { Field } from '@/modules/academics/form-kit';
import { useEnrollAdmission } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Admission } from '@/types/api';

const schema = z.object({
  admission_number: z
    .string()
    .min(1, 'Admission number is required')
    .max(40),
  roll_number: z.string().optional(),
  admission_date: z.string().optional(),
  create_parent: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function EnrollAdmissionDialog({
  admission,
  open,
  onOpenChange,
}: {
  admission: Admission | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const enrollMut = useEnrollAdmission();

  const defaultValues = useMemo<FormValues>(
    () => ({
      admission_number: '',
      roll_number: '',
      admission_date: '',
      create_parent: true,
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
    if (!admission) return;
    enrollMut.mutate(
      {
        id: admission.id,
        body: {
          admission_number: values.admission_number,
          roll_number: values.roll_number || null,
          admission_date: values.admission_date || null,
          create_parent: values.create_parent,
        },
      },
      {
        onSuccess: () => {
          toast.success('Student enrolled');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Enrollment failed', {
            description: getErrorMessage(err),
          }),
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Enroll student</DialogTitle>
          <DialogDescription>
            Convert{' '}
            <span className="font-medium text-foreground">
              {admission?.applicant_name}
            </span>{' '}
            into an enrolled student.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field
            label="Admission number"
            htmlFor="admission_number"
            error={errors.admission_number?.message}
          >
            <Input
              id="admission_number"
              placeholder="ADM-2026-001"
              invalid={!!errors.admission_number}
              {...register('admission_number')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Roll number" htmlFor="roll_number">
              <Input
                id="roll_number"
                placeholder="Optional"
                {...register('roll_number')}
              />
            </Field>
            <Field label="Admission date" htmlFor="admission_date">
              <Input
                id="admission_date"
                type="date"
                {...register('admission_date')}
              />
            </Field>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
            <div>
              <p className="text-sm font-medium">Create parent record</p>
              <p className="text-xs text-muted-foreground">
                Generate a linked parent from the applicant's contact details.
              </p>
            </div>
            <Controller
              control={control}
              name="create_parent"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={enrollMut.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={enrollMut.isPending}
              className="min-w-28"
            >
              Enroll student
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
