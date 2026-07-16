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
import {
  Field,
  SelectInput,
  MultiChipSelect,
  humanizeEnum,
} from '@/modules/academics/form-kit';
import { useProgramOptions, useParentOptions, useAcademicsEnums } from '@/modules/academics/lookups';
import { useCreateStudent, useUpdateStudent } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { EnrollmentStatus, Gender, Student } from '@/types/api';

const schema = z.object({
  admission_number: z.string().min(1, 'Admission number is required').max(40),
  roll_number: z.string().max(40).optional(),
  first_name: z.string().min(1, 'First name is required').max(120),
  last_name: z.string().min(1, 'Last name is required').max(120),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  blood_group: z.string().max(8).optional(),
  enrollment_status: z.string().min(1, 'Enrollment status is required'),
  program_id: z.string().optional(),
  admission_date: z.string().optional(),
  address: z.string().optional(),
  parent_ids: z.array(z.string()),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function StudentFormDialog({
  open,
  onOpenChange,
  student,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student?: Student | null;
}) {
  const isEdit = !!student;
  const createMut = useCreateStudent();
  const updateMut = useUpdateStudent();
  const programs = useProgramOptions();
  const parents = useParentOptions();
  const enums = useAcademicsEnums();

  const programOptions = useMemo(
    () =>
      (programs.data ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} (${p.code})`,
      })),
    [programs.data],
  );

  const parentOptions = useMemo(
    () =>
      (parents.data ?? []).map((p) => ({
        value: p.id,
        label: p.full_name,
      })),
    [parents.data],
  );

  const genderOptions = useMemo(
    () =>
      (enums.data?.genders ?? []).map((g) => ({
        value: g,
        label: humanizeEnum(g),
      })),
    [enums.data],
  );

  const statusOptions = useMemo(
    () =>
      (enums.data?.enrollment_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      admission_number: student?.admission_number ?? '',
      roll_number: student?.roll_number ?? '',
      first_name: student?.first_name ?? '',
      last_name: student?.last_name ?? '',
      email: student?.email ?? '',
      phone: student?.phone ?? '',
      gender: student?.gender ?? '',
      date_of_birth: student?.date_of_birth ?? '',
      blood_group: student?.blood_group ?? '',
      enrollment_status: student?.enrollment_status ?? 'enrolled',
      program_id: student?.program_id ?? '',
      admission_date: student?.admission_date ?? '',
      address: student?.address ?? '',
      parent_ids: student?.parents.map((p) => p.id) ?? [],
      is_active: student?.is_active ?? true,
    }),
    [student],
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
      admission_number: values.admission_number,
      roll_number: values.roll_number || null,
      first_name: values.first_name,
      last_name: values.last_name,
      email: values.email || null,
      phone: values.phone || null,
      gender: (values.gender || null) as Gender | null,
      date_of_birth: values.date_of_birth || null,
      blood_group: values.blood_group || null,
      address: values.address || null,
      admission_date: values.admission_date || null,
      enrollment_status: values.enrollment_status as EnrollmentStatus,
      program_id: values.program_id || null,
      parent_ids: values.parent_ids,
    };
    if (isEdit && student) {
      updateMut.mutate(
        { id: student.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Student updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Student created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create student', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit student' : 'New student'}</DialogTitle>
          <DialogDescription>
            Manage student details, their program and guardians.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Admission number"
              htmlFor="admission_number"
              error={errors.admission_number?.message}
            >
              <Input
                id="admission_number"
                placeholder="ADM-2026-001"
                invalid={!!errors.admission_number}
                {...register('admission_number')}
              />
            </Field>
            <Field
              label="Roll number"
              htmlFor="roll_number"
              error={errors.roll_number?.message}
            >
              <Input
                id="roll_number"
                placeholder="Optional"
                invalid={!!errors.roll_number}
                {...register('roll_number')}
              />
            </Field>
          </div>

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
              <Input
                id="phone"
                placeholder="+1 555 000 1234"
                {...register('phone')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gender">
              <Controller
                control={control}
                name="gender"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={genderOptions}
                    emptyLabel="Not specified"
                  />
                )}
              />
            </Field>
            <Field label="Date of birth" htmlFor="date_of_birth">
              <Input
                id="date_of_birth"
                type="date"
                {...register('date_of_birth')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Blood group"
              htmlFor="blood_group"
              error={errors.blood_group?.message}
            >
              <Input
                id="blood_group"
                placeholder="O+"
                invalid={!!errors.blood_group}
                {...register('blood_group')}
              />
            </Field>
            <Field
              label="Enrollment status"
              error={errors.enrollment_status?.message}
            >
              <Controller
                control={control}
                name="enrollment_status"
                render={({ field }) => (
                  <SelectInput
                    value={field.value}
                    onChange={field.onChange}
                    options={statusOptions}
                  />
                )}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Program">
              <Controller
                control={control}
                name="program_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={programOptions}
                    emptyLabel="No program"
                  />
                )}
              />
            </Field>
            <Field label="Admission date" htmlFor="admission_date">
              <Input
                id="admission_date"
                type="date"
                {...register('admission_date')}
              />
            </Field>
          </div>

          <Field label="Address" htmlFor="address">
            <textarea
              id="address"
              rows={3}
              placeholder="Optional summary…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('address')}
            />
          </Field>

          <Field label="Guardians" hint="Link this student to their guardians.">
            <Controller
              control={control}
              name="parent_ids"
              render={({ field }) => (
                <MultiChipSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={parentOptions}
                  emptyText="No guardians available."
                />
              )}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive students are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create student'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
