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
import { getPage } from '@/services/api';
import { useCreateHostelRoom, useUpdateHostelRoom } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { HostelFloor, HostelRoom } from '@/types/api';

const STATUS_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'occupied', label: 'Occupied' },
  { value: 'maintenance', label: 'Maintenance' },
];

const schema = z.object({
  hostel_floor_id: z.string().min(1, 'Floor is required'),
  room_number: z.string().min(1, 'Room number is required').max(60),
  capacity: z.coerce.number().int().min(0).optional(),
  room_type: z.string().max(60).optional(),
  status: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

export function HostelRoomFormDialog({
  open,
  onOpenChange,
  room,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room?: HostelRoom | null;
}) {
  const isEdit = !!room;
  const createMut = useCreateHostelRoom();
  const updateMut = useUpdateHostelRoom();

  const floors = useQuery({
    queryKey: ['lookup', 'hostel-floors'],
    queryFn: () =>
      getPage<HostelFloor>('/hostel-floors', {
        params: { page: 1, page_size: 100, sort: 'name' },
      }).then((p) => p.items),
    staleTime: 60_000,
  });

  const floorOptions = useMemo(
    () =>
      (floors.data ?? []).map((fl) => ({
        value: fl.id,
        label: fl.name,
      })),
    [floors.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      hostel_floor_id: room?.hostel_floor_id ?? '',
      room_number: room?.room_number ?? '',
      capacity: room?.capacity ?? undefined,
      room_type: room?.room_type ?? '',
      status: room?.status ?? 'available',
    }),
    [room],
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
      hostel_floor_id: values.hostel_floor_id,
      room_number: values.room_number,
      capacity: values.capacity ?? null,
      room_type: values.room_type || null,
      status: values.status,
    };
    if (isEdit && room) {
      updateMut.mutate(
        { id: room.id, body },
        {
          onSuccess: () => {
            toast.success('Hostel room updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Hostel room created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create hostel room', {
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
            {isEdit ? 'Edit hostel room' : 'New hostel room'}
          </DialogTitle>
          <DialogDescription>Rooms on a hostel floor.</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Floor" error={errors.hostel_floor_id?.message}>
            <Controller
              control={control}
              name="hostel_floor_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={floorOptions}
                  placeholder="Select a floor…"
                />
              )}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Room number"
              htmlFor="room_number"
              error={errors.room_number?.message}
            >
              <Input
                id="room_number"
                placeholder="G-101"
                invalid={!!errors.room_number}
                {...register('room_number')}
              />
            </Field>
            <Field
              label="Capacity"
              htmlFor="capacity"
              error={errors.capacity?.message}
            >
              <Input
                id="capacity"
                type="number"
                min={0}
                placeholder="Optional"
                invalid={!!errors.capacity}
                {...register('capacity')}
              />
            </Field>
          </div>

          <Field label="Room type" htmlFor="room_type">
            <Input
              id="room_type"
              placeholder="Optional (e.g. AC, Non-AC)"
              {...register('room_type')}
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
                  options={STATUS_OPTIONS}
                  placeholder="Select status…"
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
              {isEdit ? 'Save changes' : 'Create room'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
