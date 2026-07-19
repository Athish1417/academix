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
import { Field, SelectInput, humanizeEnum } from '@/modules/academics/form-kit';
import {
  useAcademicYearOptions,
  useExamTypeOptions,
  useGradeScaleOptions,
  useOperationsEnums,
  useProgramOptions,
} from '@/modules/academics/lookups';
import { useCreateExam, useUpdateExam } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Exam, ExamStatus } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().optional(),
  exam_type_id: z.string().min(1, 'Exam type is required'),
  academic_year_id: z.string().optional(),
  program_id: z.string().optional(),
  grade_scale_id: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  status: z.string().min(1, 'Status is required'),
});

type FormValues = z.infer<typeof schema>;

export function ExamFormDialog({
  open,
  onOpenChange,
  exam,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exam?: Exam | null;
}) {
  const isEdit = !!exam;
  const createMut = useCreateExam();
  const updateMut = useUpdateExam();
  const examTypes = useExamTypeOptions();
  const academicYears = useAcademicYearOptions();
  const programs = useProgramOptions();
  const gradeScales = useGradeScaleOptions();
  const enums = useOperationsEnums();

  const examTypeOptions = useMemo(
    () =>
      (examTypes.data ?? []).map((t) => ({
        value: t.id,
        label: `${t.name} (${t.code})`,
      })),
    [examTypes.data],
  );
  const academicYearOptions = useMemo(
    () => (academicYears.data ?? []).map((y) => ({ value: y.id, label: y.name })),
    [academicYears.data],
  );
  const programOptions = useMemo(
    () =>
      (programs.data ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} (${p.code})`,
      })),
    [programs.data],
  );
  const gradeScaleOptions = useMemo(
    () =>
      (gradeScales.data ?? []).map((g) => ({
        value: g.id,
        label: `${g.name} (${g.code})`,
      })),
    [gradeScales.data],
  );
  const statusOptions = useMemo(
    () =>
      (enums.data?.exam_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: exam?.name ?? '',
      code: exam?.code ?? '',
      description: exam?.description ?? '',
      exam_type_id: exam?.exam_type_id ?? '',
      academic_year_id: exam?.academic_year_id ?? '',
      program_id: exam?.program_id ?? '',
      grade_scale_id: exam?.grade_scale_id ?? '',
      start_date: exam?.start_date ?? '',
      end_date: exam?.end_date ?? '',
      status: exam?.status ?? 'draft',
    }),
    [exam],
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
      exam_type_id: values.exam_type_id,
      academic_year_id: values.academic_year_id || null,
      program_id: values.program_id || null,
      grade_scale_id: values.grade_scale_id || null,
      start_date: values.start_date || null,
      end_date: values.end_date || null,
      status: values.status as ExamStatus,
    };
    if (isEdit && exam) {
      updateMut.mutate(
        { id: exam.id, body: { ...body, is_active: exam.is_active } },
        {
          onSuccess: () => {
            toast.success('Exam updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Exam created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create exam', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit exam' : 'New exam'}</DialogTitle>
          <DialogDescription>
            Schedule an examination event and choose how it is graded.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Mid-term 2026"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="MID26"
                invalid={!!errors.code}
                {...register('code')}
              />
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
            <Field label="Exam type" error={errors.exam_type_id?.message}>
              <Controller
                control={control}
                name="exam_type_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={examTypeOptions}
                    placeholder="Select an exam type…"
                  />
                )}
              />
            </Field>
            <Field label="Status" error={errors.status?.message}>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={statusOptions}
                    placeholder="Select a status…"
                  />
                )}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
                    placeholder="Select a year…"
                  />
                )}
              />
            </Field>
            <Field label="Program">
              <Controller
                control={control}
                name="program_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={programOptions}
                    emptyLabel="No program"
                    placeholder="Select a program…"
                  />
                )}
              />
            </Field>
          </div>

          <Field label="Grade scale" hint="Leave empty to use the default scale.">
            <Controller
              control={control}
              name="grade_scale_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={gradeScaleOptions}
                  emptyLabel="Default grade scale"
                  placeholder="Select a grade scale…"
                />
              )}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" htmlFor="start_date">
              <Input id="start_date" type="date" {...register('start_date')} />
            </Field>
            <Field label="End date" htmlFor="end_date">
              <Input id="end_date" type="date" {...register('end_date')} />
            </Field>
          </div>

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
              {isEdit ? 'Save changes' : 'Create exam'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
