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
import { Field, SelectInput } from '@/modules/academics/form-kit';
import { useDepartmentOptions } from '@/modules/academics/lookups';
import { useCreateSubject, useUpdateSubject } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Subject } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().max(500).optional(),
  credit_hours: z.coerce.number().int().min(0).max(100).optional(),
  department_id: z.string().optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function SubjectFormDialog({
  open,
  onOpenChange,
  subject,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject?: Subject | null;
}) {
  const isEdit = !!subject;
  const createMut = useCreateSubject();
  const updateMut = useUpdateSubject();
  const departments = useDepartmentOptions();

  const departmentOptions = useMemo(
    () =>
      (departments.data ?? []).map((d) => ({
        value: d.id,
        label: `${d.name} (${d.code})`,
      })),
    [departments.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: subject?.name ?? '',
      code: subject?.code ?? '',
      description: subject?.description ?? '',
      credit_hours: subject?.credit_hours ?? undefined,
      department_id: subject?.department_id ?? '',
      is_active: subject?.is_active ?? true,
    }),
    [subject],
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
      credit_hours: values.credit_hours ?? null,
      department_id: values.department_id || null,
    };
    if (isEdit && subject) {
      updateMut.mutate(
        { id: subject.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Subject updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Subject created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create subject', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit subject' : 'New subject'}</DialogTitle>
          <DialogDescription>
            Maintain the catalog of subjects taught across departments.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Mathematics"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="MATH"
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
            label="Credit hours"
            htmlFor="credit_hours"
            error={errors.credit_hours?.message}
            hint="Optional weighting for this subject."
          >
            <Input
              id="credit_hours"
              type="number"
              min={0}
              max={100}
              placeholder="3"
              invalid={!!errors.credit_hours}
              {...register('credit_hours')}
            />
          </Field>

          <Field label="Department" hint="Optional owning department.">
            <Controller
              control={control}
              name="department_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={departmentOptions}
                  emptyLabel="No department"
                  placeholder="Select a department…"
                />
              )}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive subjects are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create subject'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
