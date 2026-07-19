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
import { useHostelBuildingOptions } from '@/modules/academics/lookups';
import { useCreateHostelFloor, useUpdateHostelFloor } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { HostelFloor } from '@/types/api';

const schema = z.object({
  hostel_building_id: z.string().min(1, 'Building is required'),
  name: z.string().min(1, 'Name is required').max(160),
  floor_number: z.coerce.number().int().min(0),
});

type FormValues = z.infer<typeof schema>;

export function HostelFloorFormDialog({
  open,
  onOpenChange,
  floor,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  floor?: HostelFloor | null;
}) {
  const isEdit = !!floor;
  const createMut = useCreateHostelFloor();
  const updateMut = useUpdateHostelFloor();
  const buildings = useHostelBuildingOptions();

  const buildingOptions = useMemo(
    () =>
      (buildings.data ?? []).map((b) => ({
        value: b.id,
        label: `${b.name} (${b.code})`,
      })),
    [buildings.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      hostel_building_id: floor?.hostel_building_id ?? '',
      name: floor?.name ?? '',
      floor_number: floor?.floor_number ?? 0,
    }),
    [floor],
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
      hostel_building_id: values.hostel_building_id,
      name: values.name,
      floor_number: values.floor_number,
    };
    if (isEdit && floor) {
      updateMut.mutate(
        { id: floor.id, body },
        {
          onSuccess: () => {
            toast.success('Hostel floor updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Hostel floor created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create hostel floor', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit hostel floor' : 'New hostel floor'}
          </DialogTitle>
          <DialogDescription>
            Floors within a hostel building.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Building" error={errors.hostel_building_id?.message}>
            <Controller
              control={control}
              name="hostel_building_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={buildingOptions}
                  placeholder="Select a building…"
                />
              )}
            />
          </Field>

          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <Input
              id="name"
              placeholder="Ground floor"
              invalid={!!errors.name}
              {...register('name')}
            />
          </Field>

          <Field
            label="Floor number"
            htmlFor="floor_number"
            error={errors.floor_number?.message}
          >
            <Input
              id="floor_number"
              type="number"
              min={0}
              invalid={!!errors.floor_number}
              {...register('floor_number')}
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
              {isEdit ? 'Save changes' : 'Create floor'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
