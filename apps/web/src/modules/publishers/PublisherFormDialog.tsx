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
import { Field } from '@/modules/academics/form-kit';
import { useCreatePublisher, useUpdatePublisher } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Publisher } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  address: z.string().max(500).optional(),
  phone: z.string().max(40).optional(),
  email: z.string().max(160).optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function PublisherFormDialog({
  open,
  onOpenChange,
  publisher,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  publisher?: Publisher | null;
}) {
  const isEdit = !!publisher;
  const createMut = useCreatePublisher();
  const updateMut = useUpdatePublisher();

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: publisher?.name ?? '',
      address: publisher?.address ?? '',
      phone: publisher?.phone ?? '',
      email: publisher?.email ?? '',
      is_active: publisher?.is_active ?? true,
    }),
    [publisher],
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
      address: values.address || undefined,
      phone: values.phone || undefined,
      email: values.email || undefined,
    };
    if (isEdit && publisher) {
      updateMut.mutate(
        { id: publisher.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Publisher updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Publisher created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create publisher', {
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
            {isEdit ? 'Edit publisher' : 'New publisher'}
          </DialogTitle>
          <DialogDescription>
            Maintain the publishers that supply library books.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <Input
              id="name"
              placeholder="Penguin Random House"
              invalid={!!errors.name}
              {...register('name')}
            />
          </Field>

          <Field label="Address" htmlFor="address">
            <textarea
              id="address"
              rows={2}
              placeholder="Optional address…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('address')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" htmlFor="phone" error={errors.phone?.message}>
              <Input
                id="phone"
                placeholder="+1 555 0100"
                invalid={!!errors.phone}
                {...register('phone')}
              />
            </Field>
            <Field label="Email" htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                placeholder="hello@publisher.com"
                invalid={!!errors.email}
                {...register('email')}
              />
            </Field>
          </div>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive publishers are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create publisher'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
