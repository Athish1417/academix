import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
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
import { useRouteOptions, useStudentOptions } from '@/modules/academics/lookups';
import { getPage } from '@/services/api';
import { useAssignTransport } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { RouteStop } from '@/types/api';

const schema = z.object({
  student_id: z.string().min(1, 'Student is required'),
  route_id: z.string().min(1, 'Route is required'),
  route_stop_id: z.string().optional(),
  start_date: z.string().optional(),
  fee_amount: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof schema>;

export function AssignmentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const assignMut = useAssignTransport();
  const students = useStudentOptions();
  const routes = useRouteOptions();

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      student_id: '',
      route_id: '',
      route_stop_id: '',
      start_date: '',
      fee_amount: 0,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        student_id: '',
        route_id: '',
        route_stop_id: '',
        start_date: '',
        fee_amount: 0,
      });
    }
  }, [open, reset]);

  const routeId = watch('route_id');

  const stopsQuery = useQuery({
    queryKey: ['route-stops', 'by-route', routeId],
    queryFn: () =>
      getPage<RouteStop>('/route-stops', {
        params: { route_id: routeId, page: 1, page_size: 100, sort: 'sequence' },
      }).then((p) => p.items),
    enabled: open && !!routeId,
  });

  const studentOptions = useMemo(
    () =>
      (students.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.full_name} (${s.admission_number})`,
      })),
    [students.data],
  );

  const routeOptions = useMemo(
    () =>
      (routes.data ?? []).map((r) => ({
        value: r.id,
        label: `${r.name} (${r.code})`,
      })),
    [routes.data],
  );

  const stopOptions = useMemo(
    () =>
      (stopsQuery.data ?? [])
        .filter((s) => s.route_id === routeId)
        .map((s) => ({ value: s.id, label: s.name })),
    [stopsQuery.data, routeId],
  );

  const onSubmit = handleSubmit((values) => {
    assignMut.mutate(
      {
        student_id: values.student_id,
        route_id: values.route_id,
        route_stop_id: values.route_stop_id || null,
        start_date: values.start_date || null,
        fee_amount: values.fee_amount,
      },
      {
        onSuccess: () => {
          toast.success('Assignment created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not assign', {
            description: getErrorMessage(err),
          }),
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New assignment</DialogTitle>
          <DialogDescription>
            Assign a student to a transport route.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Student" error={errors.student_id?.message}>
            <Controller
              control={control}
              name="student_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={studentOptions}
                  placeholder="Select a student…"
                />
              )}
            />
          </Field>

          <Field label="Route" error={errors.route_id?.message}>
            <Controller
              control={control}
              name="route_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={(v) => {
                    field.onChange(v);
                    setValue('route_stop_id', '');
                  }}
                  options={routeOptions}
                  placeholder="Select a route…"
                />
              )}
            />
          </Field>

          <Field label="Stop">
            <Controller
              control={control}
              name="route_stop_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={stopOptions}
                  emptyLabel="No stop"
                  placeholder="Select a stop…"
                  disabled={!routeId}
                />
              )}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" htmlFor="start_date">
              <Input id="start_date" type="date" {...register('start_date')} />
            </Field>
            <Field
              label="Fee amount"
              htmlFor="fee_amount"
              hint="Creates a linked fee assignment"
              error={errors.fee_amount?.message}
            >
              <Input
                id="fee_amount"
                type="number"
                min={0}
                step="0.01"
                invalid={!!errors.fee_amount}
                {...register('fee_amount')}
              />
            </Field>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={assignMut.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={assignMut.isPending}
              className="min-w-28"
            >
              Assign
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
