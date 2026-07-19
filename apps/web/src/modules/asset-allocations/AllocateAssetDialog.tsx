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
import { useAssetOptions } from '@/modules/academics/lookups';
import { useAllocateAsset } from './hooks';
import { getErrorMessage } from '@/utils/guards';

const ALLOCATED_TO_TYPES = ['teacher', 'room', 'user', 'other'] as const;

const schema = z.object({
  asset_id: z.string().min(1, 'Asset is required'),
  allocated_to_type: z.string().optional(),
  allocated_to_name: z.string().optional(),
  allocated_date: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const defaultValues: FormValues = {
  asset_id: '',
  allocated_to_type: '',
  allocated_to_name: '',
  allocated_date: '',
};

export function AllocateAssetDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const allocateMut = useAllocateAsset();
  const assets = useAssetOptions();

  const assetOptions = useMemo(
    () =>
      (assets.data ?? []).map((a) => ({
        value: a.id,
        label: `${a.name} (${a.asset_tag})`,
      })),
    [assets.data],
  );

  const typeOptions = useMemo(
    () =>
      ALLOCATED_TO_TYPES.map((t) => ({
        value: t,
        label: t.charAt(0).toUpperCase() + t.slice(1),
      })),
    [],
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
  }, [open, reset]);

  const onSubmit = handleSubmit((values) => {
    allocateMut.mutate(
      {
        asset_id: values.asset_id,
        allocated_to_type: values.allocated_to_type || null,
        allocated_to_name: values.allocated_to_name || null,
        allocated_date: values.allocated_date || null,
      },
      {
        onSuccess: () => {
          toast.success('Asset allocated');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not allocate asset', {
            description: getErrorMessage(err),
          }),
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Allocate asset</DialogTitle>
          <DialogDescription>
            Issue an asset to a teacher, room or user.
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
                  disabled={assets.isLoading}
                />
              )}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Allocated to type">
              <Controller
                control={control}
                name="allocated_to_type"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={typeOptions}
                    emptyLabel="Unspecified"
                    placeholder="Select a type…"
                  />
                )}
              />
            </Field>
            <Field label="Allocated to name" htmlFor="allocated_to_name">
              <Input
                id="allocated_to_name"
                placeholder="e.g. Jane Doe"
                {...register('allocated_to_name')}
              />
            </Field>
          </div>

          <Field label="Allocated date" htmlFor="allocated_date">
            <Input id="allocated_date" type="date" {...register('allocated_date')} />
          </Field>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={allocateMut.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={allocateMut.isPending}
              className="min-w-28"
            >
              Allocate
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
