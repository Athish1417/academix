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
import { useOperationsEnums } from '@/modules/academics/lookups';
import { useCreateRoom, useUpdateRoom } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Room, RoomType } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  code: z.string().min(1, 'Code is required').max(40),
  building: z.string().optional(),
  capacity: z.coerce.number().int().min(0).optional(),
  room_type: z.string().min(1, 'Room type is required'),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function RoomFormDialog({
  open,
  onOpenChange,
  room,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room?: Room | null;
}) {
  const isEdit = !!room;
  const createMut = useCreateRoom();
  const updateMut = useUpdateRoom();
  const enums = useOperationsEnums();

  const roomTypeOptions = useMemo(
    () =>
      (enums.data?.room_types ?? []).map((value) => ({
        value,
        label: humanizeEnum(value),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: room?.name ?? '',
      code: room?.code ?? '',
      building: room?.building ?? '',
      capacity: room?.capacity ?? undefined,
      room_type: room?.room_type ?? 'classroom',
      is_active: room?.is_active ?? true,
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
      name: values.name,
      code: values.code,
      building: values.building || null,
      capacity: values.capacity ?? null,
      room_type: values.room_type as RoomType,
    };
    if (isEdit && room) {
      updateMut.mutate(
        { id: room.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Room updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Room created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create room', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit room' : 'New room'}</DialogTitle>
          <DialogDescription>
            Manage classrooms, labs and halls.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Room 101"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="R101"
                invalid={!!errors.code}
                {...register('code')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Building" htmlFor="building">
              <Input
                id="building"
                placeholder="Optional"
                {...register('building')}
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

          <Field
            label="Room type"
            htmlFor="room_type"
            error={errors.room_type?.message}
          >
            <Controller
              control={control}
              name="room_type"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={roomTypeOptions}
                  placeholder="Select a room type…"
                />
              )}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive rooms are hidden from selection.
                </p>
              </div>
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          )}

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
