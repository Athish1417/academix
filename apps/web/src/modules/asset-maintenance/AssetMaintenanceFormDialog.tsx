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
import { useAssetOptions, useInventoryEnums } from '@/modules/academics/lookups';
import {
  useCreateAssetMaintenance,
  useUpdateAssetMaintenance,
} from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { AssetMaintenance, MaintenanceStatus } from '@/types/api';

const schema = z.object({
  asset_id: z.string().min(1, 'Asset is required'),
  maintenance_date: z.string().optional(),
  description: z.string().max(500).optional(),
  cost: z.string().optional(),
  status: z.string().min(1, 'Status is required'),
  performed_by: z.string().max(160).optional(),
});

type FormValues = z.infer<typeof schema>;

export function AssetMaintenanceFormDialog({
  open,
  onOpenChange,
  maintenance,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  maintenance?: AssetMaintenance | null;
}) {
  const isEdit = !!maintenance;
  const createMut = useCreateAssetMaintenance();
  const updateMut = useUpdateAssetMaintenance();
  const assets = useAssetOptions();
  const enums = useInventoryEnums();

  const assetOptions = useMemo(
    () =>
      (assets.data ?? []).map((a) => ({
        value: a.id,
        label: `${a.name} (${a.asset_tag})`,
      })),
    [assets.data],
  );
  const statusOptions = useMemo(
    () =>
      (enums.data?.maintenance_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      asset_id: maintenance?.asset_id ?? '',
      maintenance_date: maintenance?.maintenance_date ?? '',
      description: maintenance?.description ?? '',
      cost: maintenance?.cost != null ? String(maintenance.cost) : '',
      status: maintenance?.status ?? 'scheduled',
      performed_by: maintenance?.performed_by ?? '',
    }),
    [maintenance],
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
    const common = {
      maintenance_date: values.maintenance_date || null,
      description: values.description || undefined,
      cost: values.cost ? Number(values.cost) : null,
      status: values.status as MaintenanceStatus,
      performed_by: values.performed_by || undefined,
    };
    if (isEdit && maintenance) {
      updateMut.mutate(
        { id: maintenance.id, body: common },
        {
          onSuccess: () => {
            toast.success('Maintenance updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(
        { asset_id: values.asset_id, ...common },
        {
          onSuccess: () => {
            toast.success('Maintenance scheduled');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Could not schedule maintenance', {
              description: getErrorMessage(err),
            }),
        },
      );
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit maintenance' : 'New maintenance'}
          </DialogTitle>
          <DialogDescription>
            Schedule and track maintenance work on assets.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Asset" error={errors.asset_id?.message}>
            <Controller
              control={control}
              name="asset_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value}
                  onChange={field.onChange}
                  options={assetOptions}
                  placeholder={
                    assets.isLoading ? 'Loading assets…' : 'Select an asset…'
                  }
                  disabled={assets.isLoading || isEdit}
                />
              )}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Maintenance date" htmlFor="maintenance_date">
              <Input
                id="maintenance_date"
                type="date"
                {...register('maintenance_date')}
              />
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
            <Field label="Performed by" htmlFor="performed_by">
              <Input
                id="performed_by"
                placeholder="e.g. Maintenance team"
                {...register('performed_by')}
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
              {isEdit ? 'Save changes' : 'Create maintenance'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
