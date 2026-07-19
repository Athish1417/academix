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
import { useFinanceEnums } from '@/modules/academics/lookups';
import { useCreateFeeCategory, useUpdateFeeCategory } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { FeeCategory, FeeCategoryType } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().max(500).optional(),
  category_type: z.string().min(1, 'Type is required'),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function FeeCategoryFormDialog({
  open,
  onOpenChange,
  feeCategory,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feeCategory?: FeeCategory | null;
}) {
  const isEdit = !!feeCategory;
  const createMut = useCreateFeeCategory();
  const updateMut = useUpdateFeeCategory();
  const enums = useFinanceEnums();

  const typeOptions = useMemo(
    () =>
      (enums.data?.fee_category_types ?? []).map((t) => ({
        value: t,
        label: humanizeEnum(t),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: feeCategory?.name ?? '',
      code: feeCategory?.code ?? '',
      description: feeCategory?.description ?? '',
      category_type: feeCategory?.category_type ?? 'other',
      is_active: feeCategory?.is_active ?? true,
    }),
    [feeCategory],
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
      description: values.description || undefined,
      category_type: values.category_type as FeeCategoryType,
    };
    if (isEdit && feeCategory) {
      updateMut.mutate(
        { id: feeCategory.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Fee category updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Fee category created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create fee category', {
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
            {isEdit ? 'Edit fee category' : 'New fee category'}
          </DialogTitle>
          <DialogDescription>
            Group fees into categories used when composing fee structures.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Tuition"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="TUIT"
                invalid={!!errors.code}
                {...register('code')}
              />
            </Field>
          </div>

          <Field
            label="Type"
            error={errors.category_type?.message}
            hint="How this fee is classified."
          >
            <Controller
              control={control}
              name="category_type"
              render={({ field }) => (
                <SelectInput
                  value={field.value}
                  onChange={field.onChange}
                  options={typeOptions}
                  placeholder="Select a type…"
                />
              )}
            />
          </Field>

          <Field label="Description" htmlFor="description">
            <textarea
              id="description"
              rows={3}
              placeholder="Optional summary…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('description')}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive categories are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
