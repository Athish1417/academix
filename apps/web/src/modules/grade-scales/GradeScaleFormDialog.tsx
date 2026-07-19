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
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toaster';
import { Field } from '@/modules/academics/form-kit';
import { useCreateGradeScale, useUpdateGradeScale } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { GradeScale } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  code: z.string().min(1, 'Code is required').max(40),
  description: z.string().optional(),
  is_default: z.boolean(),
  bands: z
    .array(
      z.object({
        grade: z.string().min(1, 'Grade is required'),
        min_percent: z.coerce.number().min(0).max(100),
        max_percent: z.coerce.number().min(0).max(100),
        grade_point: z.coerce.number().min(0).max(10).optional(),
      }),
    )
    .min(1, 'Add at least one band'),
});

type FormValues = z.infer<typeof schema>;

export function GradeScaleFormDialog({
  open,
  onOpenChange,
  gradeScale,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  gradeScale?: GradeScale | null;
}) {
  const isEdit = !!gradeScale;
  const createMut = useCreateGradeScale();
  const updateMut = useUpdateGradeScale();

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: gradeScale?.name ?? '',
      code: gradeScale?.code ?? '',
      description: gradeScale?.description ?? '',
      is_default: gradeScale?.is_default ?? false,
      bands:
        gradeScale?.bands.map((b) => ({
          grade: b.grade,
          min_percent: b.min_percent,
          max_percent: b.max_percent,
          grade_point: b.grade_point ?? undefined,
        })) ?? [{ grade: '', min_percent: 0, max_percent: 0 }],
    }),
    [gradeScale],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });

  const { fields, append, remove } = useFieldArray({ control, name: 'bands' });

  useEffect(() => {
    if (open) reset(defaultValues);
  }, [open, defaultValues, reset]);

  const pending = createMut.isPending || updateMut.isPending;

  const onSubmit = handleSubmit((values) => {
    const body = {
      name: values.name,
      code: values.code,
      description: values.description || undefined,
      is_default: values.is_default,
      bands: values.bands.map((b) => ({
        grade: b.grade,
        min_percent: b.min_percent,
        max_percent: b.max_percent,
        grade_point: b.grade_point ?? null,
      })),
    };
    if (isEdit && gradeScale) {
      updateMut.mutate(
        { id: gradeScale.id, body: { ...body, is_active: gradeScale.is_active } },
        {
          onSuccess: () => {
            toast.success('Grade scale updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Grade scale created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create grade scale', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit grade scale' : 'New grade scale'}
          </DialogTitle>
          <DialogDescription>
            Map percentage ranges to grades used when grading exams.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Standard scale"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="STD"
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

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
            <div>
              <p className="text-sm font-medium">Default scale</p>
              <p className="text-xs text-muted-foreground">
                Used when an exam has no grade scale set.
              </p>
            </div>
            <Controller
              control={control}
              name="is_default"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Grade bands</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({ grade: '', min_percent: 0, max_percent: 0 })
                }
              >
                <Plus className="size-4" />
                Add band
              </Button>
            </div>
            {typeof errors.bands?.message === 'string' && (
              <p className="text-xs text-destructive">{errors.bands.message}</p>
            )}

            <div className="space-y-2">
              {fields.map((f, i) => (
                <div
                  key={f.id}
                  className="flex items-end gap-2 rounded-lg border border-border bg-muted/20 p-2.5"
                >
                  <Field
                    label="Grade"
                    error={errors.bands?.[i]?.grade?.message}
                  >
                    <Input
                      placeholder="A"
                      invalid={!!errors.bands?.[i]?.grade}
                      {...register(`bands.${i}.grade` as const)}
                    />
                  </Field>
                  <Field
                    label="Min %"
                    error={errors.bands?.[i]?.min_percent?.message}
                  >
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      invalid={!!errors.bands?.[i]?.min_percent}
                      {...register(`bands.${i}.min_percent` as const)}
                    />
                  </Field>
                  <Field
                    label="Max %"
                    error={errors.bands?.[i]?.max_percent?.message}
                  >
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      invalid={!!errors.bands?.[i]?.max_percent}
                      {...register(`bands.${i}.max_percent` as const)}
                    />
                  </Field>
                  <Field
                    label="Point"
                    error={errors.bands?.[i]?.grade_point?.message}
                  >
                    <Input
                      type="number"
                      min={0}
                      max={10}
                      step="0.1"
                      placeholder="—"
                      invalid={!!errors.bands?.[i]?.grade_point}
                      {...register(`bands.${i}.grade_point` as const)}
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove band"
                    className="shrink-0"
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
              {isEdit ? 'Save changes' : 'Create grade scale'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
