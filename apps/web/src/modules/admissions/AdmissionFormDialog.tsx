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
import { useAcademicsEnums, useProgramOptions } from '@/modules/academics/lookups';
import { useCreateAdmission, useUpdateAdmission } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Admission } from '@/types/api';

const schema = z.object({
  application_number: z
    .string()
    .min(1, 'Application number is required')
    .max(40),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  parent_name: z.string().optional(),
  parent_phone: z.string().optional(),
  applied_date: z.string().optional(),
  program_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function AdmissionFormDialog({
  open,
  onOpenChange,
  admission,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  admission?: Admission | null;
}) {
  const isEdit = !!admission;
  const createMut = useCreateAdmission();
  const updateMut = useUpdateAdmission();
  const enums = useAcademicsEnums();
  const programs = useProgramOptions();

  const genderOptions = useMemo(
    () =>
      (enums.data?.genders ?? []).map((g) => ({
        value: g,
        label: humanizeEnum(g),
      })),
    [enums.data],
  );

  const programOptions = useMemo(
    () =>
      (programs.data ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} (${p.code})`,
      })),
    [programs.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      application_number: admission?.application_number ?? '',
      first_name: admission?.first_name ?? '',
      last_name: admission?.last_name ?? '',
      email: admission?.email ?? '',
      phone: admission?.phone ?? '',
      gender: admission?.gender ?? '',
      date_of_birth: admission?.date_of_birth ?? '',
      parent_name: admission?.parent_name ?? '',
      parent_phone: admission?.parent_phone ?? '',
      applied_date: admission?.applied_date ?? '',
      program_id: admission?.program_id ?? '',
    }),
    [admission],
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
      application_number: values.application_number,
      first_name: values.first_name,
      last_name: values.last_name,
      email: values.email || null,
      phone: values.phone || null,
      gender: (values.gender || null) as Admission['gender'],
      date_of_birth: values.date_of_birth || null,
      parent_name: values.parent_name || null,
      parent_phone: values.parent_phone || null,
      applied_date: values.applied_date || null,
      program_id: values.program_id || null,
    };
    if (isEdit && admission) {
      updateMut.mutate(
        { id: admission.id, body },
        {
          onSuccess: () => {
            toast.success('Application updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Application created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create application', {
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
            {isEdit ? 'Edit application' : 'New application'}
          </DialogTitle>
          <DialogDescription>
            Capture applicant details. Status is managed through the pipeline
            actions.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field
            label="Application number"
            htmlFor="application_number"
            error={errors.application_number?.message}
          >
            <Input
              id="application_number"
              placeholder="APP-2026-001"
              invalid={!!errors.application_number}
              {...register('application_number')}
            />
          </Field>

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
              <Input id="phone" placeholder="Optional" {...register('phone')} />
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
            <Field label="Parent name" htmlFor="parent_name">
              <Input
                id="parent_name"
                placeholder="Optional"
                {...register('parent_name')}
              />
            </Field>
            <Field label="Parent phone" htmlFor="parent_phone">
              <Input
                id="parent_phone"
                placeholder="Optional"
                {...register('parent_phone')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Applied date" htmlFor="applied_date">
              <Input
                id="applied_date"
                type="date"
                {...register('applied_date')}
              />
            </Field>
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
                    placeholder="Select a program…"
                  />
                )}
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
              {isEdit ? 'Save changes' : 'Create application'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
