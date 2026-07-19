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
  useExamOptions,
  useSectionOptions,
  useSubjectOptions,
  useRoomOptions,
} from '@/modules/academics/lookups';
import { useCreateExamSchedule, useUpdateExamSchedule } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { ExamSchedule } from '@/types/api';

const schema = z.object({
  exam_id: z.string().min(1, 'Exam is required'),
  section_id: z.string().min(1, 'Section is required'),
  subject_id: z.string().min(1, 'Subject is required'),
  room_id: z.string().optional(),
  exam_date: z.string().optional(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  max_marks: z.coerce.number().gt(0),
  pass_marks: z.coerce.number().min(0),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function ExamScheduleFormDialog({
  open,
  onOpenChange,
  schedule,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule?: ExamSchedule | null;
}) {
  const isEdit = !!schedule;
  const createMut = useCreateExamSchedule();
  const updateMut = useUpdateExamSchedule();
  const exams = useExamOptions();
  const sections = useSectionOptions();
  const subjects = useSubjectOptions();
  const rooms = useRoomOptions();

  const examOptions = useMemo(
    () =>
      (exams.data ?? []).map((e) => ({
        value: e.id,
        label: `${e.name} (${e.code})`,
      })),
    [exams.data],
  );

  const sectionOptions = useMemo(
    () =>
      (sections.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.name} (${s.code})`,
      })),
    [sections.data],
  );

  const subjectOptions = useMemo(
    () =>
      (subjects.data ?? []).map((su) => ({
        value: su.id,
        label: `${su.name} (${su.code})`,
      })),
    [subjects.data],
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
      exam_id: schedule?.exam_id ?? '',
      section_id: schedule?.section_id ?? '',
      subject_id: schedule?.subject_id ?? '',
      room_id: schedule?.room_id ?? '',
      exam_date: schedule?.exam_date ?? '',
      start_time: schedule?.start_time ?? '',
      end_time: schedule?.end_time ?? '',
      max_marks: schedule?.max_marks ?? 100,
      pass_marks: schedule?.pass_marks ?? 33,
      is_active: schedule?.is_active ?? true,
    }),
    [schedule],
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
    if (isEdit && schedule) {
      updateMut.mutate(
        {
          id: schedule.id,
          body: {
            section_id: values.section_id,
            subject_id: values.subject_id,
            room_id: values.room_id || null,
            exam_date: values.exam_date || null,
            start_time: values.start_time || null,
            end_time: values.end_time || null,
            max_marks: values.max_marks,
            pass_marks: values.pass_marks,
            is_active: values.is_active,
          },
        },
        {
          onSuccess: () => {
            toast.success('Exam schedule updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(
        {
          exam_id: values.exam_id,
          section_id: values.section_id,
          subject_id: values.subject_id,
          room_id: values.room_id || null,
          exam_date: values.exam_date || null,
          start_time: values.start_time || null,
          end_time: values.end_time || null,
          max_marks: values.max_marks,
          pass_marks: values.pass_marks,
        },
        {
          onSuccess: () => {
            toast.success('Exam schedule created');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Could not create exam schedule', {
              description: getErrorMessage(err),
            }),
        },
      );
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit exam schedule' : 'New exam schedule'}
          </DialogTitle>
          <DialogDescription>
            Per-subject sittings for each exam and section.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Exam" error={errors.exam_id?.message}>
            <Controller
              control={control}
              name="exam_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={examOptions}
                  placeholder="Select an exam…"
                  disabled={isEdit}
                />
              )}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Section" error={errors.section_id?.message}>
              <Controller
                control={control}
                name="section_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={sectionOptions}
                    placeholder="Select a section…"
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

          <Field label="Exam date" htmlFor="exam_date">
            <Input id="exam_date" type="date" {...register('exam_date')} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start time" htmlFor="start_time">
              <Input id="start_time" type="time" {...register('start_time')} />
            </Field>
            <Field label="End time" htmlFor="end_time">
              <Input id="end_time" type="time" {...register('end_time')} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Max marks"
              htmlFor="max_marks"
              error={errors.max_marks?.message}
            >
              <Input
                id="max_marks"
                type="number"
                min={0}
                invalid={!!errors.max_marks}
                {...register('max_marks')}
              />
            </Field>
            <Field
              label="Pass marks"
              htmlFor="pass_marks"
              error={errors.pass_marks?.message}
            >
              <Input
                id="pass_marks"
                type="number"
                min={0}
                invalid={!!errors.pass_marks}
                {...register('pass_marks')}
              />
            </Field>
          </div>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive schedules are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create schedule'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
