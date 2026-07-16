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
import {
  useAcademicsEnums,
  useDepartmentOptions,
} from '@/modules/academics/lookups';
import { useCreateTeacher, useUpdateTeacher } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type {
  CreateTeacherRequest,
  Gender,
  Teacher,
  TeacherStatus,
} from '@/types/api';

const schema = z.object({
  employee_code: z.string().min(1, 'Employee code is required').max(40),
  first_name: z.string().min(1, 'First name is required').max(120),
  last_name: z.string().min(1, 'Last name is required').max(120),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  gender: z.string().optional(),
  status: z.string().min(1, 'Status is required'),
  department_id: z.string().optional(),
  qualification: z.string().optional(),
  designation: z.string().optional(),
  date_of_birth: z.string().optional(),
  date_of_joining: z.string().optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function TeacherFormDialog({
  open,
  onOpenChange,
  teacher,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacher?: Teacher | null;
}) {
  const isEdit = !!teacher;
  const createMut = useCreateTeacher();
  const updateMut = useUpdateTeacher();
  const enums = useAcademicsEnums();
  const departments = useDepartmentOptions();

  const genderOptions = useMemo(
    () =>
      (enums.data?.genders ?? []).map((value) => ({
        value,
        label: humanizeEnum(value),
      })),
    [enums.data],
  );

  const statusOptions = useMemo(
    () =>
      (enums.data?.teacher_statuses ?? []).map((value) => ({
        value,
        label: humanizeEnum(value),
      })),
    [enums.data],
  );

  const departmentOptions = useMemo(
    () =>
      (departments.data ?? []).map((d) => ({
        value: d.id,
        label: `${d.name} (${d.code})`,
      })),
    [departments.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      employee_code: teacher?.employee_code ?? '',
      first_name: teacher?.first_name ?? '',
      last_name: teacher?.last_name ?? '',
      email: teacher?.email ?? '',
      phone: teacher?.phone ?? '',
      gender: teacher?.gender ?? '',
      status: teacher?.status ?? 'active',
      department_id: teacher?.department_id ?? '',
      qualification: teacher?.qualification ?? '',
      designation: teacher?.designation ?? '',
      date_of_birth: teacher?.date_of_birth ?? '',
      date_of_joining: teacher?.date_of_joining ?? '',
      is_active: teacher?.is_active ?? true,
    }),
    [teacher],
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
    const body: CreateTeacherRequest = {
      employee_code: values.employee_code,
      first_name: values.first_name,
      last_name: values.last_name,
      email: values.email || null,
      phone: values.phone || null,
      gender: (values.gender || null) as Gender | null,
      department_id: values.department_id || null,
      qualification: values.qualification || undefined,
      designation: values.designation || undefined,
      date_of_birth: values.date_of_birth || null,
      date_of_joining: values.date_of_joining || null,
      status: values.status as TeacherStatus,
    };
    if (isEdit && teacher) {
      updateMut.mutate(
        { id: teacher.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Teacher updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Teacher created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create teacher', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit teacher' : 'New teacher'}</DialogTitle>
          <DialogDescription>
            Manage teaching staff, their departments and status.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Employee code"
              htmlFor="employee_code"
              error={errors.employee_code?.message}
            >
              <Input
                id="employee_code"
                placeholder="EMP-001"
                invalid={!!errors.employee_code}
                {...register('employee_code')}
              />
            </Field>
            <Field
              label="Designation"
              htmlFor="designation"
              error={errors.designation?.message}
            >
              <Input
                id="designation"
                placeholder="Senior Lecturer"
                {...register('designation')}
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
            <Field label="Phone" htmlFor="phone" error={errors.phone?.message}>
              <Input
                id="phone"
                placeholder="+1 555 000 1234"
                {...register('phone')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gender" error={errors.gender?.message}>
              <Controller
                control={control}
                name="gender"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={genderOptions}
                    emptyLabel="Not specified"
                    placeholder="Select gender…"
                  />
                )}
              />
            </Field>
            <Field label="Status" error={errors.status?.message}>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={statusOptions}
                    placeholder="Select status…"
                  />
                )}
              />
            </Field>
          </div>

          <Field label="Department">
            <Controller
              control={control}
              name="department_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={departmentOptions}
                  emptyLabel="No department"
                  placeholder="Select a department…"
                />
              )}
            />
          </Field>

          <Field
            label="Qualification"
            htmlFor="qualification"
            error={errors.qualification?.message}
          >
            <Input
              id="qualification"
              placeholder="M.Sc. Mathematics"
              {...register('qualification')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Date of birth"
              htmlFor="date_of_birth"
              error={errors.date_of_birth?.message}
            >
              <Input
                id="date_of_birth"
                type="date"
                {...register('date_of_birth')}
              />
            </Field>
            <Field
              label="Date of joining"
              htmlFor="date_of_joining"
              error={errors.date_of_joining?.message}
            >
              <Input
                id="date_of_joining"
                type="date"
                {...register('date_of_joining')}
              />
            </Field>
          </div>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive teachers are hidden from selection.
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
              {isEdit ? 'Save changes' : 'Create teacher'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
