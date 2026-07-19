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
import { Field, SelectInput } from '@/modules/academics/form-kit';
import {
  useSubjectOptions,
  useTeacherOptions,
  useRoomOptions,
} from '@/modules/academics/lookups';
import { useCreateTimetableSlot, useUpdateTimetableSlot } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type {
  TimetableSlot,
  DayOfWeek,
  CreateTimetableSlotRequest,
  UpdateTimetableSlotRequest,
} from '@/types/api';

const DAY_OPTIONS = [
  { value: '0', label: 'Monday' },
  { value: '1', label: 'Tuesday' },
  { value: '2', label: 'Wednesday' },
  { value: '3', label: 'Thursday' },
  { value: '4', label: 'Friday' },
  { value: '5', label: 'Saturday' },
  { value: '6', label: 'Sunday' },
];

const schema = z.object({
  subject_id: z.string().min(1, 'Subject is required'),
  teacher_id: z.string().optional(),
  room_id: z.string().optional(),
  day_of_week: z.string().min(1, 'Day is required'),
  start_time: z.string().min(1, 'Start time is required'),
  end_time: z.string().min(1, 'End time is required'),
  label: z.string().max(160).optional(),
});

type FormValues = z.infer<typeof schema>;

/** Ensure the API always receives HH:MM:SS even if the time input yields HH:MM. */
function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

/** Trim a stored HH:MM:SS back to HH:MM for the time input's initial value. */
function toInputTime(value: string | undefined): string {
  return value ? value.slice(0, 5) : '';
}

export function TimetableSlotFormDialog({
  open,
  onOpenChange,
  sectionId,
  slot,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sectionId: string;
  slot?: TimetableSlot | null;
}) {
  const isEdit = !!slot;
  const createMut = useCreateTimetableSlot();
  const updateMut = useUpdateTimetableSlot();

  const subjects = useSubjectOptions();
  const teachers = useTeacherOptions();
  const rooms = useRoomOptions();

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
      subject_id: slot?.subject_id ?? '',
      teacher_id: slot?.teacher_id ?? '',
      room_id: slot?.room_id ?? '',
      day_of_week: slot ? String(slot.day_of_week) : '',
      start_time: toInputTime(slot?.start_time),
      end_time: toInputTime(slot?.end_time),
      label: slot?.label ?? '',
    }),
    [slot],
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
    const shared = {
      subject_id: values.subject_id,
      teacher_id: values.teacher_id || null,
      room_id: values.room_id || null,
      day_of_week: Number(values.day_of_week) as DayOfWeek,
      start_time: normalizeTime(values.start_time),
      end_time: normalizeTime(values.end_time),
      label: values.label || null,
    };

    if (isEdit && slot) {
      const body: UpdateTimetableSlotRequest = { ...shared };
      updateMut.mutate(
        { id: slot.id, body },
        {
          onSuccess: () => {
            toast.success('Slot updated');
            onOpenChange(false);
          },
          onError: (err) => {
            const message = getErrorMessage(err);
            toast.error('Scheduling conflict', { description: message });
          },
        },
      );
    } else {
      const body: CreateTimetableSlotRequest = {
        section_id: sectionId,
        ...shared,
      };
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Slot added');
          onOpenChange(false);
        },
        onError: (err) => {
          const message = getErrorMessage(err);
          toast.error('Scheduling conflict', { description: message });
        },
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit slot' : 'Add slot'}</DialogTitle>
          <DialogDescription>
            Schedule a class for this section. Conflicts with existing slots are
            checked on save.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field
            label="Subject"
            error={errors.subject_id?.message}
            hint="The subject taught during this slot."
          >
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

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Teacher">
              <Controller
                control={control}
                name="teacher_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={teacherOptions}
                    emptyLabel="No teacher"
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
          </div>

          <Field label="Day" error={errors.day_of_week?.message}>
            <Controller
              control={control}
              name="day_of_week"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={DAY_OPTIONS}
                  placeholder="Select a day…"
                />
              )}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Start time"
              htmlFor="start_time"
              error={errors.start_time?.message}
            >
              <Input
                id="start_time"
                type="time"
                invalid={!!errors.start_time}
                {...register('start_time')}
              />
            </Field>
            <Field
              label="End time"
              htmlFor="end_time"
              error={errors.end_time?.message}
            >
              <Input
                id="end_time"
                type="time"
                invalid={!!errors.end_time}
                {...register('end_time')}
              />
            </Field>
          </div>

          <Field
            label="Label"
            htmlFor="label"
            hint="Optional note (e.g. Lab, Double period)."
          >
            <Input id="label" placeholder="Optional…" {...register('label')} />
          </Field>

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
              {isEdit ? 'Save changes' : 'Add slot'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
