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
import { Field, MultiChipSelect } from '@/modules/academics/form-kit';
import { useStudentOptions } from '@/modules/academics/lookups';
import { useCreateParent, useUpdateParent } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Parent } from '@/types/api';

const schema = z.object({
  first_name: z.string().min(1, 'First name is required').max(120),
  last_name: z.string().min(1, 'Last name is required').max(120),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  occupation: z.string().optional(),
  address: z.string().optional(),
  student_ids: z.array(z.string()),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function ParentFormDialog({
  open,
  onOpenChange,
  parent,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parent?: Parent | null;
}) {
  const isEdit = !!parent;
  const createMut = useCreateParent();
  const updateMut = useUpdateParent();
  const students = useStudentOptions();

  const studentOptions = useMemo(
    () =>
      (students.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.full_name} (${s.admission_number})`,
      })),
    [students.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      first_name: parent?.first_name ?? '',
      last_name: parent?.last_name ?? '',
      email: parent?.email ?? '',
      phone: parent?.phone ?? '',
      occupation: parent?.occupation ?? '',
      address: parent?.address ?? '',
      student_ids: parent?.students.map((s) => s.id) ?? [],
      is_active: parent?.is_active ?? true,
    }),
    [parent],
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
      first_name: values.first_name,
      last_name: values.last_name,
      email: values.email || null,
      phone: values.phone || null,
      occupation: values.occupation || null,
      address: values.address || null,
      student_ids: values.student_ids,
    };
    if (isEdit && parent) {
      updateMut.mutate(
        { id: parent.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Parent updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Parent created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create parent', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit guardian' : 'New guardian'}</DialogTitle>
          <DialogDescription>
            Manage guardian details and link them to their students.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="First name"
              htmlFor="first_name"
              error={errors.first_name?.message}
            >
              <Input
                id="first_name"
                placeholder="Jane"
                invalid={!!errors.first_name}
                {...register('first_name')}
              />
            </Field>
            <Field
              label="Last name"
              htmlFor="last_name"
              error={errors.last_name?.message}
            >
              <Input
                id="last_name"
                placeholder="Doe"
                invalid={!!errors.last_name}
                {...register('last_name')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                placeholder="jane@example.com"
                invalid={!!errors.email}
                {...register('email')}
              />
            </Field>
            <Field label="Phone" htmlFor="phone">
              <Input id="phone" placeholder="+1 555 000 1234" {...register('phone')} />
            </Field>
          </div>

          <Field label="Occupation" htmlFor="occupation">
            <Input
              id="occupation"
              placeholder="Optional"
              {...register('occupation')}
            />
          </Field>

          <Field label="Address" htmlFor="address">
            <textarea
              id="address"
              rows={3}
              placeholder="Optional summary…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('address')}
            />
          </Field>

          <Field label="Students" hint="Link this guardian to their students.">
            <Controller
              control={control}
              name="student_ids"
              render={({ field }) => (
                <MultiChipSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={studentOptions}
                  emptyText="No students available."
                />
              )}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive guardians are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create guardian'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
