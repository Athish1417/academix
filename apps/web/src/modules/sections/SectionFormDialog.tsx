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
import {
  useProgramOptions,
  useAcademicYearOptions,
  useTeacherOptions,
  useRoomOptions,
} from '@/modules/academics/lookups';
import { useCreateSection, useUpdateSection } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Section } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  code: z.string().min(1, 'Code is required').max(40),
  capacity: z.coerce.number().int().min(0).optional(),
  program_id: z.string().min(1, 'Program is required'),
  academic_year_id: z.string().optional(),
  class_teacher_id: z.string().optional(),
  room_id: z.string().optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function SectionFormDialog({
  open,
  onOpenChange,
  section,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  section?: Section | null;
}) {
  const isEdit = !!section;
  const createMut = useCreateSection();
  const updateMut = useUpdateSection();
  const programs = useProgramOptions();
  const academicYears = useAcademicYearOptions();
  const teachers = useTeacherOptions();
  const rooms = useRoomOptions();

  const programOptions = useMemo(
    () =>
      (programs.data ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} (${p.code})`,
      })),
    [programs.data],
  );

  const academicYearOptions = useMemo(
    () =>
      (academicYears.data ?? []).map((y) => ({
        value: y.id,
        label: y.name,
      })),
    [academicYears.data],
  );

  const teacherOptions = useMemo(
    () =>
      (teachers.data ?? []).map((t) => ({
        value: t.id,
        label: `${t.full_name} (${t.employee_code})`,
      })),
    [teachers.data],
  );

  const roomOptions = useMemo(
    () =>
      (rooms.data ?? []).map((r) => ({
        value: r.id,
        label: `${r.name} (${r.code})`,
      })),
    [rooms.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: section?.name ?? '',
      code: section?.code ?? '',
      capacity: section?.capacity ?? undefined,
      program_id: section?.program_id ?? '',
      academic_year_id: section?.academic_year_id ?? '',
      class_teacher_id: section?.class_teacher_id ?? '',
      room_id: section?.room_id ?? '',
      is_active: section?.is_active ?? true,
    }),
    [section],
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
      capacity: values.capacity ?? null,
      program_id: values.program_id,
      academic_year_id: values.academic_year_id || null,
      class_teacher_id: values.class_teacher_id || null,
      room_id: values.room_id || null,
    };
    if (isEdit && section) {
      updateMut.mutate(
        { id: section.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Section updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Section created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create section', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit section' : 'New section'}</DialogTitle>
          <DialogDescription>
            Class groups (e.g. Grade 10-A) students belong to.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Grade 10-A"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="G10A"
                invalid={!!errors.code}
                {...register('code')}
              />
            </Field>
          </div>

          <Field
            label="Capacity"
            htmlFor="capacity"
            error={errors.capacity?.message}
          >
            <Input
              id="capacity"
              type="number"
              min={0}
              placeholder="Optional"
              invalid={!!errors.capacity}
              {...register('capacity')}
            />
          </Field>

          <Field label="Program" error={errors.program_id?.message}>
            <Controller
              control={control}
              name="program_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={programOptions}
                  placeholder="Select a program…"
                />
              )}
            />
          </Field>

          <Field label="Academic year">
            <Controller
              control={control}
              name="academic_year_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={academicYearOptions}
                  emptyLabel="No academic year"
                  placeholder="Select an academic year…"
                />
              )}
            />
          </Field>

          <Field label="Class teacher">
            <Controller
              control={control}
              name="class_teacher_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={teacherOptions}
                  emptyLabel="No class teacher"
                  placeholder="Select a teacher…"
                />
              )}
            />
          </Field>

          <Field label="Room">
            <Controller
              control={control}
              name="room_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={roomOptions}
                  emptyLabel="No room"
                  placeholder="Select a room…"
                />
              )}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive sections are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create section'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
