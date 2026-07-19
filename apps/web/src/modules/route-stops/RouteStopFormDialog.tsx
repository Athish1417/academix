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
import { useRouteOptions } from '@/modules/academics/lookups';
import { useCreateRouteStop, useUpdateRouteStop } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { RouteStop } from '@/types/api';

const schema = z.object({
  route_id: z.string().min(1, 'Route is required'),
  name: z.string().min(1, 'Name is required').max(160),
  sequence: z.coerce.number().min(0),
  pickup_time: z.string().optional(),
  fare: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

/** Convert an "HH:MM" time input value to "HH:MM:SS" for the API. */
function toApiTime(value?: string): string | null {
  if (!value) return null;
  return value.length === 5 ? `${value}:00` : value;
}

export function RouteStopFormDialog({
  open,
  onOpenChange,
  stop,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stop?: RouteStop | null;
}) {
  const isEdit = !!stop;
  const createMut = useCreateRouteStop();
  const updateMut = useUpdateRouteStop();
  const routes = useRouteOptions();

  const routeOptions = useMemo(
    () =>
      (routes.data ?? []).map((r) => ({
        value: r.id,
        label: `${r.name} (${r.code})`,
      })),
    [routes.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      route_id: stop?.route_id ?? '',
      name: stop?.name ?? '',
      sequence: stop?.sequence ?? 0,
      pickup_time: stop?.pickup_time ?? '',
      fare: stop?.fare != null ? String(stop.fare) : '',
    }),
    [stop],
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
    const fare = values.fare ? Number(values.fare) : null;
    if (isEdit && stop) {
      updateMut.mutate(
        {
          id: stop.id,
          body: {
            name: values.name,
            sequence: values.sequence,
            pickup_time: toApiTime(values.pickup_time),
            fare,
          },
        },
        {
          onSuccess: () => {
            toast.success('Route stop updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(
        {
          route_id: values.route_id,
          name: values.name,
          sequence: values.sequence,
          pickup_time: toApiTime(values.pickup_time),
          fare,
        },
        {
          onSuccess: () => {
            toast.success('Route stop created');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Could not create route stop', {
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
            {isEdit ? 'Edit route stop' : 'New route stop'}
          </DialogTitle>
          <DialogDescription>
            Ordered pickup points along a transport route.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Route" error={errors.route_id?.message}>
            <Controller
              control={control}
              name="route_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={routeOptions}
                  placeholder="Select a route…"
                  disabled={isEdit}
                />
              )}
            />
          </Field>

          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <Input
              id="name"
              placeholder="Central Market"
              invalid={!!errors.name}
              {...register('name')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="Sequence"
              htmlFor="sequence"
              error={errors.sequence?.message}
            >
              <Input
                id="sequence"
                type="number"
                min={0}
                invalid={!!errors.sequence}
                {...register('sequence')}
              />
            </Field>
            <Field label="Pickup time" htmlFor="pickup_time">
              <Input id="pickup_time" type="time" {...register('pickup_time')} />
            </Field>
            <Field label="Fare" htmlFor="fare">
              <Input
                id="fare"
                type="number"
                min={0}
                step="0.01"
                {...register('fare')}
              />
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
              {isEdit ? 'Save changes' : 'Create stop'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
