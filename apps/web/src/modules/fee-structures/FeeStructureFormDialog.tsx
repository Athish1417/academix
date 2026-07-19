import { useEffect, useMemo } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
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
import {
  useProgramOptions,
  useAcademicYearOptions,
  useFeeCategoryOptions,
} from '@/modules/academics/lookups';
import { useCreateFeeStructure, useUpdateFeeStructure } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { FeeStructure } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().max(500).optional(),
  program_id: z.string().optional(),
  academic_year_id: z.string().optional(),
  fine_per_day: z.coerce.number().min(0),
  items: z
    .array(
      z.object({
        fee_category_id: z.string().min(1, 'Category is required'),
        amount: z.coerce.number().min(0),
        label: z.string().optional(),
      }),
    )
    .min(1, 'Add at least one item'),
});

type FormValues = z.infer<typeof schema>;

export function FeeStructureFormDialog({
  open,
  onOpenChange,
  feeStructure,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feeStructure?: FeeStructure | null;
}) {
  const isEdit = !!feeStructure;
  const createMut = useCreateFeeStructure();
  const updateMut = useUpdateFeeStructure();
  const programs = useProgramOptions();
  const years = useAcademicYearOptions();
  const categories = useFeeCategoryOptions();

  const programOptions = useMemo(
    () => (programs.data ?? []).map((p) => ({ value: p.id, label: p.name })),
    [programs.data],
  );
  const yearOptions = useMemo(
    () => (years.data ?? []).map((y) => ({ value: y.id, label: y.name })),
    [years.data],
  );
  const categoryOptions = useMemo(
    () =>
      (categories.data ?? []).map((c) => ({
        value: c.id,
        label: `${c.name} (${c.code})`,
      })),
    [categories.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: feeStructure?.name ?? '',
      code: feeStructure?.code ?? '',
      description: feeStructure?.description ?? '',
      program_id: feeStructure?.program_id ?? '',
      academic_year_id: feeStructure?.academic_year_id ?? '',
      fine_per_day: feeStructure?.fine_per_day ?? 0,
      items:
        feeStructure?.items.map((i) => ({
          fee_category_id: i.fee_category_id,
          amount: i.amount,
          label: i.label ?? '',
        })) ?? [{ fee_category_id: '', amount: 0, label: '' }],
    }),
    [feeStructure],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  useEffect(() => {
    if (open) reset(defaultValues);
  }, [open, defaultValues, reset]);

  const pending = createMut.isPending || updateMut.isPending;

  const onSubmit = handleSubmit((values) => {
    const body = {
      name: values.name,
      code: values.code,
      description: values.description || undefined,
      program_id: values.program_id || null,
      academic_year_id: values.academic_year_id || null,
      fine_per_day: values.fine_per_day,
      items: values.items.map((i) => ({
        fee_category_id: i.fee_category_id,
        amount: i.amount,
        label: i.label || null,
      })),
    };
    if (isEdit && feeStructure) {
      updateMut.mutate(
        { id: feeStructure.id, body: { ...body, is_active: feeStructure.is_active } },
        {
          onSuccess: () => {
            toast.success('Fee structure updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Fee structure created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create fee structure', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit fee structure' : 'New fee structure'}
          </DialogTitle>
          <DialogDescription>
            Compose a set of fees charged to a program or academic year.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Grade 10 fees"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="G10"
                invalid={!!errors.code}
                {...register('code')}
              />
            </Field>
          </div>

          <Field label="Description" htmlFor="description">
            <textarea
              id="description"
              rows={2}
              placeholder="Optional summary…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('description')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Program" hint="Optional program this applies to.">
              <Controller
                control={control}
                name="program_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={programOptions}
                    emptyLabel="No program"
                    placeholder="Select a program…"
                  />
                )}
              />
            </Field>
            <Field label="Academic year" hint="Optional academic year.">
              <Controller
                control={control}
                name="academic_year_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={yearOptions}
                    emptyLabel="No academic year"
                    placeholder="Select a year…"
                  />
                )}
              />
            </Field>
          </div>

          <Field
            label="Fine per day"
            htmlFor="fine_per_day"
            error={errors.fine_per_day?.message}
            hint="Late fee charged per overdue day."
          >
            <Input
              id="fine_per_day"
              type="number"
              min={0}
              step="0.01"
              invalid={!!errors.fine_per_day}
              {...register('fine_per_day')}
            />
          </Field>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Line items</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({ fee_category_id: '', amount: 0, label: '' })
                }
              >
                <Plus className="size-4" />
                Add item
              </Button>
            </div>
            {typeof errors.items?.message === 'string' && (
              <p className="text-xs text-destructive">{errors.items.message}</p>
            )}

            <div className="space-y-2">
              {fields.map((f, i) => (
                <div
                  key={f.id}
                  className="flex items-end gap-2 rounded-lg border border-border bg-muted/20 p-2.5"
                >
                  <Field
                    label="Category"
                    error={errors.items?.[i]?.fee_category_id?.message}
                  >
                    <Controller
                      control={control}
                      name={`items.${i}.fee_category_id` as const}
                      render={({ field }) => (
                        <SelectInput
                          value={field.value}
                          onChange={field.onChange}
                          options={categoryOptions}
                          placeholder="Select category…"
                        />
                      )}
                    />
                  </Field>
                  <Field
                    label="Amount"
                    error={errors.items?.[i]?.amount?.message}
                  >
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      invalid={!!errors.items?.[i]?.amount}
                      {...register(`items.${i}.amount` as const)}
                    />
                  </Field>
                  <Field label="Label">
                    <Input
                      placeholder="Optional"
                      {...register(`items.${i}.label` as const)}
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove item"
                    className="shrink-0"
                    disabled={fields.length <= 1}
                    onClick={() => remove(i)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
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
              {isEdit ? 'Save changes' : 'Create structure'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
