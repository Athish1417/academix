import { useEffect, useMemo, useState } from 'react';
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
import { useTeacherOptions } from '@/modules/academics/lookups';
import { useCreateDepartment, useUpdateDepartment } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Department } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().max(500).optional(),
  head_teacher_id: z.string().optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

const STOPWORDS = new Set(['and', 'of', 'the', 'for', 'in', '&']);

/**
 * Suggest a department code from its name.
 * Single word -> first 4 letters (Mathematics -> MATH); multiple words ->
 * initials (Artificial Intelligence -> AI). Always editable by the user.
 */
export function suggestCode(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w && !STOPWORDS.has(w.toLowerCase()));
  if (words.length === 0) return '';
  if (words.length === 1) {
    return words[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
  }
  return words
    .map((w) => w[0])
    .join('')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase();
}

export function DepartmentFormDialog({
  open,
  onOpenChange,
  department,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department?: Department | null;
}) {
  const isEdit = !!department;
  const createMut = useCreateDepartment();
  const updateMut = useUpdateDepartment();
  const teachers = useTeacherOptions();
  // Once the user edits the code manually, stop auto-suggesting.
  const [codeTouched, setCodeTouched] = useState(false);

  const teacherOptions = useMemo(
    () =>
      (teachers.data ?? []).map((t) => ({
        value: t.id,
        label: `${t.full_name} (${t.employee_code})`,
      })),
    [teachers.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: department?.name ?? '',
      code: department?.code ?? '',
      description: department?.description ?? '',
      head_teacher_id: department?.head_teacher_id ?? '',
      is_active: department?.is_active ?? true,
    }),
    [department],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });

  useEffect(() => {
    if (open) {
      reset(defaultValues);
      setCodeTouched(false);
    }
  }, [open, defaultValues, reset]);

  // Auto-suggest the code from the name while creating (until manually edited).
  const nameValue = watch('name');
  useEffect(() => {
    if (open && !isEdit && !codeTouched) {
      setValue('code', suggestCode(nameValue ?? ''));
    }
  }, [nameValue, open, isEdit, codeTouched, setValue]);

  const codeReg = register('code');
  const pending = createMut.isPending || updateMut.isPending;

  const onSubmit = handleSubmit((values) => {
    const body = {
      name: values.name,
      code: values.code,
      description: values.description || undefined,
      head_teacher_id: values.head_teacher_id || null,
    };
    if (isEdit && department) {
      updateMut.mutate(
        { id: department.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Department updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Department created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create department', {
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
            {isEdit ? 'Edit department' : 'New department'}
          </DialogTitle>
          <DialogDescription>
            Organize subjects, programs and teaching staff into departments.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Computer Science"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field
              label="Code"
              htmlFor="code"
              error={errors.code?.message}
              hint={isEdit ? undefined : 'Auto-suggested — edit if needed.'}
            >
              <Input
                id="code"
                placeholder="CS"
                invalid={!!errors.code}
                {...codeReg}
                onChange={(e) => {
                  codeReg.onChange(e);
                  setCodeTouched(true);
                }}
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

          <Field label="Head teacher" hint="Optional department lead.">
            <Controller
              control={control}
              name="head_teacher_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={teacherOptions}
                  emptyLabel="No head teacher"
                  placeholder="Select a teacher…"
                />
              )}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive departments are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create department'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
