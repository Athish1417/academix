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
import { useCreateVendor, useUpdateVendor } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Vendor } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  contact_person: z.string().max(160).optional(),
  phone: z.string().max(40).optional(),
  email: z.string().max(160).optional(),
  address: z.string().max(500).optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function VendorFormDialog({
  open,
  onOpenChange,
  vendor,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendor?: Vendor | null;
}) {
  const isEdit = !!vendor;
  const createMut = useCreateVendor();
  const updateMut = useUpdateVendor();

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: vendor?.name ?? '',
      code: vendor?.code ?? '',
      contact_person: vendor?.contact_person ?? '',
      phone: vendor?.phone ?? '',
      email: vendor?.email ?? '',
      address: vendor?.address ?? '',
      is_active: vendor?.is_active ?? true,
    }),
    [vendor],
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
      contact_person: values.contact_person || undefined,
      phone: values.phone || undefined,
      email: values.email || undefined,
      address: values.address || undefined,
    };
    if (isEdit && vendor) {
      updateMut.mutate(
        { id: vendor.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Vendor updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Vendor created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create vendor', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit vendor' : 'New vendor'}</DialogTitle>
          <DialogDescription>
            Suppliers and vendors that provide assets and services.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Acme Supplies"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="ACME"
                invalid={!!errors.code}
                {...register('code')}
              />
            </Field>
            <Field label="Contact person" htmlFor="contact_person">
              <Input
                id="contact_person"
                placeholder="Jane Doe"
                {...register('contact_person')}
              />
            </Field>
            <Field label="Phone" htmlFor="phone">
              <Input id="phone" placeholder="+1 555 0100" {...register('phone')} />
            </Field>
          </div>

          <Field label="Email" htmlFor="email">
            <Input
              id="email"
              type="email"
              placeholder="sales@acme.com"
              {...register('email')}
            />
          </Field>

          <Field label="Address" htmlFor="address">
            <textarea
              id="address"
              rows={3}
              placeholder="Optional address…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('address')}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive vendors are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create vendor'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
