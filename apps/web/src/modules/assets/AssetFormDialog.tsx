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
  useAssetCategoryOptions,
  useVendorOptions,
  useInventoryEnums,
} from '@/modules/academics/lookups';
import { useCreateAsset, useUpdateAsset } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Asset, AssetStatus } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  asset_tag: z.string().min(1, 'Asset tag is required').max(80),
  description: z.string().max(500).optional(),
  asset_category_id: z.string().optional(),
  vendor_id: z.string().optional(),
  purchase_date: z.string().optional(),
  cost: z.string().optional(),
  quantity: z.string().optional(),
  status: z.string().min(1, 'Status is required'),
  location: z.string().max(160).optional(),
});

type FormValues = z.infer<typeof schema>;

export function AssetFormDialog({
  open,
  onOpenChange,
  asset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: Asset | null;
}) {
  const isEdit = !!asset;
  const createMut = useCreateAsset();
  const updateMut = useUpdateAsset();
  const categories = useAssetCategoryOptions();
  const vendors = useVendorOptions();
  const enums = useInventoryEnums();

  const categoryOptions = useMemo(
    () =>
      (categories.data ?? []).map((c) => ({
        value: c.id,
        label: `${c.name} (${c.code})`,
      })),
    [categories.data],
  );
  const vendorOptions = useMemo(
    () =>
      (vendors.data ?? []).map((v) => ({
        value: v.id,
        label: `${v.name} (${v.code})`,
      })),
    [vendors.data],
  );
  const statusOptions = useMemo(
    () =>
      (enums.data?.asset_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: asset?.name ?? '',
      asset_tag: asset?.asset_tag ?? '',
      description: asset?.description ?? '',
      asset_category_id: asset?.asset_category_id ?? '',
      vendor_id: asset?.vendor_id ?? '',
      purchase_date: asset?.purchase_date ?? '',
      cost: asset?.cost != null ? String(asset.cost) : '',
      quantity: asset?.quantity != null ? String(asset.quantity) : '1',
      status: asset?.status ?? 'available',
      location: asset?.location ?? '',
    }),
    [asset],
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
      asset_tag: values.asset_tag,
      description: values.description || undefined,
      asset_category_id: values.asset_category_id || null,
      vendor_id: values.vendor_id || null,
      purchase_date: values.purchase_date || null,
      cost: values.cost ? Number(values.cost) : null,
      quantity: values.quantity ? Number(values.quantity) : 1,
      status: values.status as AssetStatus,
      location: values.location || undefined,
    };
    if (isEdit && asset) {
      updateMut.mutate(
        { id: asset.id, body },
        {
          onSuccess: () => {
            toast.success('Asset updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Asset created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create asset', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit asset' : 'New asset'}</DialogTitle>
          <DialogDescription>
            Track physical assets, their category, vendor and status.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Projector"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field
              label="Asset tag"
              htmlFor="asset_tag"
              error={errors.asset_tag?.message}
            >
              <Input
                id="asset_tag"
                placeholder="AST-0001"
                invalid={!!errors.asset_tag}
                {...register('asset_tag')}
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
            <Field label="Category">
              <Controller
                control={control}
                name="asset_category_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={categoryOptions}
                    emptyLabel="No category"
                    placeholder="Select a category…"
                  />
                )}
              />
            </Field>
            <Field label="Vendor">
              <Controller
                control={control}
                name="vendor_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={vendorOptions}
                    emptyLabel="No vendor"
                    placeholder="Select a vendor…"
                  />
                )}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Purchase date" htmlFor="purchase_date">
              <Input id="purchase_date" type="date" {...register('purchase_date')} />
            </Field>
            <Field label="Cost" htmlFor="cost">
              <Input
                id="cost"
                type="number"
                min={0}
                step="0.01"
                placeholder="0.00"
                {...register('cost')}
              />
            </Field>
            <Field label="Quantity" htmlFor="quantity">
              <Input
                id="quantity"
                type="number"
                min={1}
                placeholder="1"
                {...register('quantity')}
              />
            </Field>
            <Field label="Status" error={errors.status?.message}>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <SelectInput
                    value={field.value}
                    onChange={field.onChange}
                    options={statusOptions}
                    placeholder="Select a status…"
                  />
                )}
              />
            </Field>
          </div>

          <Field label="Location" htmlFor="location">
            <Input
              id="location"
              placeholder="Store room A"
              {...register('location')}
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
              {isEdit ? 'Save changes' : 'Create asset'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
