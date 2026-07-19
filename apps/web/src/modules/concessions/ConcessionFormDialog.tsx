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
import { useCreateConcession, useUpdateConcession } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Concession, ConcessionType } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().max(500).optional(),
  concession_type: z.string().min(1, 'Type is required'),
  value: z.coerce.number().min(0, 'Value must be positive'),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function ConcessionFormDialog({
  open,
  onOpenChange,
  concession,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  concession?: Concession | null;
}) {
  const isEdit = !!concession;
  const createMut = useCreateConcession();
  const updateMut = useUpdateConcession();
  const enums = useFinanceEnums();

  const typeOptions = useMemo(
    () =>
      (enums.data?.concession_types ?? []).map((t) => ({
        value: t,
        label: humanizeEnum(t),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: concession?.name ?? '',
      code: concession?.code ?? '',
      description: concession?.description ?? '',
      concession_type: concession?.concession_type ?? 'percentage',
      value: concession?.value ?? 0,
      is_active: concession?.is_active ?? true,
    }),
    [concession],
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
      concession_type: values.concession_type as ConcessionType,
      value: values.value,
    };
    if (isEdit && concession) {
      updateMut.mutate(
        { id: concession.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Concession updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Concession created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create concession', {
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
            {isEdit ? 'Edit concession' : 'New concession'}
          </DialogTitle>
          <DialogDescription>
            Define a discount applied to student fee assignments.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Sibling discount"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="SIB"
                invalid={!!errors.code}
                {...register('code')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" error={errors.concession_type?.message}>
              <Controller
                control={control}
                name="concession_type"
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
            <Field label="Value" htmlFor="value" error={errors.value?.message}>
              <Input
                id="value"
                type="number"
                min={0}
                step="0.01"
                placeholder="0"
                invalid={!!errors.value}
                {...register('value')}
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

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive concessions are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create concession'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
