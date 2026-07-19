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
import { useVehicleOptions } from '@/modules/academics/lookups';
import { useCreateRoute, useUpdateRoute } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Route } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().max(500).optional(),
  fare: z.coerce.number().min(0),
  vehicle_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function RouteFormDialog({
  open,
  onOpenChange,
  route,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  route?: Route | null;
}) {
  const isEdit = !!route;
  const createMut = useCreateRoute();
  const updateMut = useUpdateRoute();
  const vehicles = useVehicleOptions();

  const vehicleOptions = useMemo(
    () =>
      (vehicles.data ?? []).map((v) => ({
        value: v.id,
        label: v.registration_number,
      })),
    [vehicles.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: route?.name ?? '',
      code: route?.code ?? '',
      description: route?.description ?? '',
      fare: route?.fare ?? 0,
      vehicle_id: route?.vehicle_id ?? '',
    }),
    [route],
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
      description: values.description || null,
      fare: values.fare,
      vehicle_id: values.vehicle_id || null,
    };
    if (isEdit && route) {
      updateMut.mutate(
        { id: route.id, body },
        {
          onSuccess: () => {
            toast.success('Route updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Route created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create route', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit route' : 'New route'}</DialogTitle>
          <DialogDescription>
            Define transport routes with a base fare and vehicle.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="North Circle"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="RT-01"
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
            <Field label="Fare" htmlFor="fare" error={errors.fare?.message}>
              <Input
                id="fare"
                type="number"
                min={0}
                step="0.01"
                invalid={!!errors.fare}
                {...register('fare')}
              />
            </Field>
            <Field label="Vehicle">
              <Controller
                control={control}
                name="vehicle_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={vehicleOptions}
                    emptyLabel="No vehicle"
                    placeholder="Select a vehicle…"
                  />
                )}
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
              {isEdit ? 'Save changes' : 'Create route'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
