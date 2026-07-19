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
import { useCreateExamType, useUpdateExamType } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { ExamType } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().optional(),
  weightage: z.coerce.number().min(0).max(100).optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function ExamTypeFormDialog({
  open,
  onOpenChange,
  examType,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  examType?: ExamType | null;
}) {
  const isEdit = !!examType;
  const createMut = useCreateExamType();
  const updateMut = useUpdateExamType();

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: examType?.name ?? '',
      code: examType?.code ?? '',
      description: examType?.description ?? '',
      weightage: examType?.weightage ?? undefined,
      is_active: examType?.is_active ?? true,
    }),
    [examType],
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
      code: values.code,
      description: values.description || undefined,
      weightage: values.weightage ?? null,
    };
    if (isEdit && examType) {
      updateMut.mutate(
        { id: examType.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Exam type updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Exam type created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create exam type', {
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
            {isEdit ? 'Edit exam type' : 'New exam type'}
          </DialogTitle>
          <DialogDescription>
            Categories of examinations (e.g. Midterm, Final).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Midterm"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="MID"
                invalid={!!errors.code}
                {...register('code')}
              />
            </Field>
          </div>

          <Field label="Description" htmlFor="description">
            <textarea
              id="description"
              rows={3}
              placeholder="Optional summary…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('description')}
            />
          </Field>

          <Field
            label="Weightage"
            htmlFor="weightage"
            hint="Optional contribution to the final grade (0–100%)."
            error={errors.weightage?.message}
          >
            <Input
              id="weightage"
              type="number"
              min={0}
              max={100}
              placeholder="30"
              invalid={!!errors.weightage}
              {...register('weightage')}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive exam types are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create exam type'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
