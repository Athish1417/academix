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
import { Field, SelectInput, humanizeEnum } from '@/modules/academics/form-kit';
import { useAcademicsEnums, useDepartmentOptions } from '@/modules/academics/lookups';
import { useCreateProgram, useUpdateProgram } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Program } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().max(500).optional(),
  level: z.string().min(1, 'Level is required'),
  duration_years: z.coerce.number().int().min(1).max(12).optional(),
  department_id: z.string().optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function ProgramFormDialog({
  open,
  onOpenChange,
  program,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  program?: Program | null;
}) {
  const isEdit = !!program;
  const createMut = useCreateProgram();
  const updateMut = useUpdateProgram();
  const enums = useAcademicsEnums();
  const departments = useDepartmentOptions();

  const levelOptions = useMemo(
    () =>
      (enums.data?.program_levels ?? []).map((value) => ({
        value,
        label: humanizeEnum(value),
      })),
    [enums.data],
  );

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
      name: program?.name ?? '',
      code: program?.code ?? '',
      description: program?.description ?? '',
      level: program?.level ?? 'secondary',
      duration_years: program?.duration_years ?? undefined,
      department_id: program?.department_id ?? '',
      is_active: program?.is_active ?? true,
    }),
    [program],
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
      level: values.level as Program['level'],
      duration_years: values.duration_years ?? null,
      department_id: values.department_id || null,
    };
    if (isEdit && program) {
      updateMut.mutate(
        { id: program.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Program updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Program created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create program', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit program' : 'New program'}</DialogTitle>
          <DialogDescription>
            Define the programs and grade levels students enroll in.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Secondary School"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="SEC"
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

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Level" error={errors.level?.message}>
              <Controller
                control={control}
                name="level"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={levelOptions}
                    placeholder="Select a level…"
                  />
                )}
              />
            </Field>
            <Field
              label="Duration (years)"
              htmlFor="duration_years"
              error={errors.duration_years?.message}
            >
              <Input
                id="duration_years"
                type="number"
                min={1}
                max={12}
                placeholder="Optional"
                invalid={!!errors.duration_years}
                {...register('duration_years')}
              />
            </Field>
          </div>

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
                  Inactive programs are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create program'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
