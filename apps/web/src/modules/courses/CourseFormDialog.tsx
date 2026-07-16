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
import { Field, SelectInput, MultiChipSelect } from '@/modules/academics/form-kit';
import {
  useProgramOptions,
  useSubjectOptions,
  useTeacherOptions,
} from '@/modules/academics/lookups';
import { useCreateCourse, useUpdateCourse } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Course } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().max(500).optional(),
  credits: z.coerce.number().int().min(0).max(100).optional(),
  program_id: z.string().min(1, 'Program is required'),
  subject_id: z.string().min(1, 'Subject is required'),
  teacher_ids: z.array(z.string()),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function CourseFormDialog({
  open,
  onOpenChange,
  course,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course?: Course | null;
}) {
  const isEdit = !!course;
  const createMut = useCreateCourse();
  const updateMut = useUpdateCourse();
  const programs = useProgramOptions();
  const subjects = useSubjectOptions();
  const teachers = useTeacherOptions();

  const programOptions = useMemo(
    () =>
      (programs.data ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} (${p.code})`,
      })),
    [programs.data],
  );

  const subjectOptions = useMemo(
    () =>
      (subjects.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.name} (${s.code})`,
      })),
    [subjects.data],
  );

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
      name: course?.name ?? '',
      code: course?.code ?? '',
      description: course?.description ?? '',
      credits: course?.credits ?? undefined,
      program_id: course?.program_id ?? '',
      subject_id: course?.subject_id ?? '',
      teacher_ids: course?.teachers.map((t) => t.id) ?? [],
      is_active: course?.is_active ?? true,
    }),
    [course],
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
      credits: values.credits ?? null,
      program_id: values.program_id,
      subject_id: values.subject_id,
      teacher_ids: values.teacher_ids,
    };
    if (isEdit && course) {
      updateMut.mutate(
        { id: course.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Course updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Course created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create course', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit course' : 'New course'}</DialogTitle>
          <DialogDescription>
            Offer subjects within programs and assign teachers.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Algebra I"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="ALG101"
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
            label="Credits"
            htmlFor="credits"
            error={errors.credits?.message}
          >
            <Input
              id="credits"
              type="number"
              min={0}
              max={100}
              placeholder="Optional"
              invalid={!!errors.credits}
              {...register('credits')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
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
            <Field label="Subject" error={errors.subject_id?.message}>
              <Controller
                control={control}
                name="subject_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={subjectOptions}
                    placeholder="Select a subject…"
                  />
                )}
              />
            </Field>
          </div>

          <Field
            label="Teachers"
            hint="Assign one or more teachers to this course."
            error={errors.teacher_ids?.message}
          >
            <Controller
              control={control}
              name="teacher_ids"
              render={({ field }) => (
                <MultiChipSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={teacherOptions}
                  emptyText="No teachers available."
                />
              )}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive courses are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create course'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
