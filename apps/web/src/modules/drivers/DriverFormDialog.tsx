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
import { useFacilitiesEnums } from '@/modules/academics/lookups';
import { useCreateDriver, useUpdateDriver } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Driver, DriverStatus } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  license_number: z.string().min(1, 'License number is required').max(80),
  phone: z.string().max(40).optional(),
  status: z.string().min(1),
  address: z.string().max(500).optional(),
});

type FormValues = z.infer<typeof schema>;

export function DriverFormDialog({
  open,
  onOpenChange,
  driver,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driver?: Driver | null;
}) {
  const isEdit = !!driver;
  const createMut = useCreateDriver();
  const updateMut = useUpdateDriver();
  const facilities = useFacilitiesEnums();

  const statusOptions = useMemo(
    () =>
      (facilities.data?.driver_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [facilities.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: driver?.name ?? '',
      license_number: driver?.license_number ?? '',
      phone: driver?.phone ?? '',
      status: driver?.status ?? 'active',
      address: driver?.address ?? '',
    }),
    [driver],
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
      license_number: values.license_number,
      phone: values.phone || null,
      status: values.status as DriverStatus,
      address: values.address || null,
    };
    if (isEdit && driver) {
      updateMut.mutate(
        { id: driver.id, body },
        {
          onSuccess: () => {
            toast.success('Driver updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Driver created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create driver', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit driver' : 'New driver'}</DialogTitle>
          <DialogDescription>
            Maintain driver records and licensing details.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Ramesh Kumar"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field
              label="License number"
              htmlFor="license_number"
              error={errors.license_number?.message}
            >
              <Input
                id="license_number"
                placeholder="DL-1420110012345"
                invalid={!!errors.license_number}
                {...register('license_number')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" htmlFor="phone">
              <Input id="phone" placeholder="+91 98765 43210" {...register('phone')} />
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

          <Field label="Address" htmlFor="address">
            <textarea
              id="address"
              rows={3}
              placeholder="Optional address…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('address')}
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
              {isEdit ? 'Save changes' : 'Create driver'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
