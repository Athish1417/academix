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
import { useCreateAcademicYear, useUpdateAcademicYear } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { AcademicYear } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(80),
  code: z.string().max(40).optional(),
  description: z.string().max(500).optional(),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  is_current: z.boolean(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function AcademicYearFormDialog({
  open,
  onOpenChange,
  academicYear,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  academicYear?: AcademicYear | null;
}) {
  const isEdit = !!academicYear;
  const createMut = useCreateAcademicYear();
  const updateMut = useUpdateAcademicYear();

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: academicYear?.name ?? '',
      code: academicYear?.code ?? '',
      description: academicYear?.description ?? '',
      start_date: academicYear?.start_date ?? '',
      end_date: academicYear?.end_date ?? '',
      is_current: academicYear?.is_current ?? false,
      is_active: academicYear?.is_active ?? true,
    }),
    [academicYear],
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

  const pending = createMut.isPending || updateMut.isPending;

  const onSubmit = handleSubmit((values) => {
    const body = {
      name: values.name,
      code: values.code || null,
      description: values.description || null,
      start_date: values.start_date,
      end_date: values.end_date,
      is_current: values.is_current,
    };
    if (isEdit && academicYear) {
      updateMut.mutate(
        { id: academicYear.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Academic year updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Academic year created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create academic year', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit academic year' : 'New academic year'}
          </DialogTitle>
          <DialogDescription>
            Define the academic years your institution operates in.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="2026-2027"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field
              label="Code"
              htmlFor="code"
              hint="Optional short code."
              error={errors.code?.message}
            >
              <Input id="code" placeholder="AY-26" {...register('code')} />
            </Field>
          </div>

          <Field label="Description" htmlFor="description">
            <textarea
              id="description"
              rows={2}
              placeholder="Optional summary…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('description')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Start date"
              htmlFor="start_date"
              error={errors.start_date?.message}
            >
              <Input
                id="start_date"
                type="date"
                invalid={!!errors.start_date}
                {...register('start_date')}
              />
            </Field>
            <Field
              label="End date"
              htmlFor="end_date"
              error={errors.end_date?.message}
            >
              <Input
                id="end_date"
                type="date"
                invalid={!!errors.end_date}
                {...register('end_date')}
              />
            </Field>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
            <div>
              <p className="text-sm font-medium">Current year</p>
              <p className="text-xs text-muted-foreground">
                Mark this as the active academic year.
              </p>
            </div>
            <Controller
              control={control}
              name="is_current"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive academic years are hidden from selection.
                </p>
              </div>
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          )}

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
              {isEdit ? 'Save changes' : 'Create academic year'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
