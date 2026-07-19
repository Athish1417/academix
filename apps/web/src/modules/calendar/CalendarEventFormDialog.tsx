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
import {
  useOperationsEnums,
  useAcademicYearOptions,
} from '@/modules/academics/lookups';
import { useCreateCalendarEvent, useUpdateCalendarEvent } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { CalendarEvent, CalendarEventType } from '@/types/api';

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().optional(),
  event_type: z.string().min(1, 'Event type is required'),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().optional(),
  is_holiday: z.boolean(),
  academic_year_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function CalendarEventFormDialog({
  open,
  onOpenChange,
  event,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: CalendarEvent | null;
}) {
  const isEdit = !!event;
  const createMut = useCreateCalendarEvent();
  const updateMut = useUpdateCalendarEvent();
  const enums = useOperationsEnums();
  const academicYears = useAcademicYearOptions();

  const eventTypeOptions = useMemo(
    () =>
      (enums.data?.calendar_event_types ?? []).map((t) => ({
        value: t,
        label: humanizeEnum(t),
      })),
    [enums.data],
  );

  const academicYearOptions = useMemo(
    () =>
      (academicYears.data ?? []).map((y) => ({
        value: y.id,
        label: y.name,
      })),
    [academicYears.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      title: event?.title ?? '',
      description: event?.description ?? '',
      event_type: event?.event_type ?? 'event',
      start_date: event?.start_date ?? '',
      end_date: event?.end_date ?? '',
      is_holiday: event?.is_holiday ?? false,
      academic_year_id: event?.academic_year_id ?? '',
    }),
    [event],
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
      title: values.title,
      description: values.description || undefined,
      event_type: values.event_type as CalendarEventType,
      start_date: values.start_date,
      end_date: values.end_date || null,
      is_holiday: values.is_holiday,
      academic_year_id: values.academic_year_id || null,
    };
    if (isEdit && event) {
      updateMut.mutate(
        { id: event.id, body: { ...body, is_active: event.is_active } },
        {
          onSuccess: () => {
            toast.success('Event updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Event created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create event', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit event' : 'New event'}</DialogTitle>
          <DialogDescription>
            Holidays, events and activities across the academic year.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Title" htmlFor="title" error={errors.title?.message}>
            <Input
              id="title"
              placeholder="Independence Day"
              invalid={!!errors.title}
              {...register('title')}
            />
          </Field>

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
            label="Event type"
            error={errors.event_type?.message}
          >
            <Controller
              control={control}
              name="event_type"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={eventTypeOptions}
                  placeholder="Select event type…"
                />
              )}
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
            <Field label="End date" htmlFor="end_date">
              <Input id="end_date" type="date" {...register('end_date')} />
            </Field>
          </div>

          <Field label="Academic year" hint="Optional linked academic year.">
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

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
            <div>
              <p className="text-sm font-medium">Holiday</p>
              <p className="text-xs text-muted-foreground">
                Mark this event as a school holiday.
              </p>
            </div>
            <Controller
              control={control}
              name="is_holiday"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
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
              {isEdit ? 'Save changes' : 'Create event'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
