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
import {
  useHostelRoomOptions,
  useFacilitiesEnums,
} from '@/modules/academics/lookups';
import { useCreateHostelBed, useUpdateHostelBed } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { HostelBed, BedStatus } from '@/types/api';

const schema = z.object({
  hostel_room_id: z.string().min(1, 'Room is required'),
  bed_number: z.string().min(1, 'Bed number is required').max(60),
  status: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

export function HostelBedFormDialog({
  open,
  onOpenChange,
  bed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bed?: HostelBed | null;
}) {
  const isEdit = !!bed;
  const createMut = useCreateHostelBed();
  const updateMut = useUpdateHostelBed();
  const rooms = useHostelRoomOptions();
  const facilities = useFacilitiesEnums();

  const roomOptions = useMemo(
    () =>
      (rooms.data ?? []).map((r) => ({
        value: r.id,
        label: r.room_number,
      })),
    [rooms.data],
  );

  const statusOptions = useMemo(
    () =>
      (facilities.data?.bed_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [facilities.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      hostel_room_id: bed?.hostel_room_id ?? '',
      bed_number: bed?.bed_number ?? '',
      status: bed?.status ?? 'available',
    }),
    [bed],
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
      hostel_room_id: values.hostel_room_id,
      bed_number: values.bed_number,
      status: values.status as BedStatus,
    };
    if (isEdit && bed) {
      updateMut.mutate(
        { id: bed.id, body },
        {
          onSuccess: () => {
            toast.success('Hostel bed updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Hostel bed created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create hostel bed', {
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
            {isEdit ? 'Edit hostel bed' : 'New hostel bed'}
          </DialogTitle>
          <DialogDescription>Beds within a hostel room.</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Room" error={errors.hostel_room_id?.message}>
            <Controller
              control={control}
              name="hostel_room_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={roomOptions}
                  placeholder="Select a room…"
                />
              )}
            />
          </Field>

          <Field
            label="Bed number"
            htmlFor="bed_number"
            error={errors.bed_number?.message}
          >
            <Input
              id="bed_number"
              placeholder="B1"
              invalid={!!errors.bed_number}
              {...register('bed_number')}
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
                  options={statusOptions}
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
              {isEdit ? 'Save changes' : 'Create bed'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
