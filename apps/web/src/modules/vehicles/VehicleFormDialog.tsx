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
import { useDriverOptions, useFacilitiesEnums } from '@/modules/academics/lookups';
import { useCreateVehicle, useUpdateVehicle } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Vehicle, VehicleStatus } from '@/types/api';

const schema = z.object({
  registration_number: z
    .string()
    .min(1, 'Registration number is required')
    .max(60),
  model: z.string().max(120).optional(),
  capacity: z.string().optional(),
  vehicle_type: z.string().max(60).optional(),
  status: z.string().min(1),
  driver_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function VehicleFormDialog({
  open,
  onOpenChange,
  vehicle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle?: Vehicle | null;
}) {
  const isEdit = !!vehicle;
  const createMut = useCreateVehicle();
  const updateMut = useUpdateVehicle();
  const facilities = useFacilitiesEnums();
  const drivers = useDriverOptions();

  const statusOptions = useMemo(
    () =>
      (facilities.data?.vehicle_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [facilities.data],
  );

  const driverOptions = useMemo(
    () => (drivers.data ?? []).map((d) => ({ value: d.id, label: d.name })),
    [drivers.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      registration_number: vehicle?.registration_number ?? '',
      model: vehicle?.model ?? '',
      capacity: vehicle?.capacity != null ? String(vehicle.capacity) : '',
      vehicle_type: vehicle?.vehicle_type ?? '',
      status: vehicle?.status ?? 'active',
      driver_id: vehicle?.driver_id ?? '',
    }),
    [vehicle],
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
      registration_number: values.registration_number,
      model: values.model || null,
      capacity: values.capacity ? Number(values.capacity) : null,
      vehicle_type: values.vehicle_type || null,
      status: values.status as VehicleStatus,
      driver_id: values.driver_id || null,
    };
    if (isEdit && vehicle) {
      updateMut.mutate(
        { id: vehicle.id, body },
        {
          onSuccess: () => {
            toast.success('Vehicle updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Vehicle created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create vehicle', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit vehicle' : 'New vehicle'}</DialogTitle>
          <DialogDescription>
            Register buses and vans and assign a driver.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field
            label="Registration number"
            htmlFor="registration_number"
            error={errors.registration_number?.message}
          >
            <Input
              id="registration_number"
              placeholder="KA-01-AB-1234"
              invalid={!!errors.registration_number}
              {...register('registration_number')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Model" htmlFor="model">
              <Input id="model" placeholder="Tata Starbus" {...register('model')} />
            </Field>
            <Field label="Capacity" htmlFor="capacity">
              <Input
                id="capacity"
                type="number"
                min={0}
                placeholder="40"
                {...register('capacity')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Vehicle type" htmlFor="vehicle_type">
              <Input
                id="vehicle_type"
                placeholder="Bus"
                {...register('vehicle_type')}
              />
            </Field>
            <Field label="Status">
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

          <Field label="Driver">
            <Controller
              control={control}
              name="driver_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={driverOptions}
                  emptyLabel="No driver"
                  placeholder="Select a driver…"
                />
              )}
            />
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
              {isEdit ? 'Save changes' : 'Create vehicle'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
