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
  MultiChipSelect,
  SelectInput,
  humanizeEnum,
} from '@/modules/academics/form-kit';
import { useCreateUser, useUpdateUser, useRoles } from './hooks';
import { useDepartmentOptions } from '@/modules/academics/lookups';
import { getErrorMessage } from '@/utils/guards';
import type {
  CreateUserRequest,
  Gender,
  UpdateUserRequest,
  User,
} from '@/types/api';

const GENDERS: Gender[] = ['male', 'female', 'other'];

const createSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters'),
  phone: z.string().optional(),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  address: z.string().max(500).optional(),
  department_id: z.string().optional(),
  role_ids: z.array(z.string()).min(1, 'Select at least one role'),
  is_active: z.boolean(),
});

const editSchema = createSchema.partial({ password: true });

type FormValues = z.infer<typeof createSchema>;

export function UserFormDialog({
  open,
  onOpenChange,
  user,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User | null;
}) {
  const isEdit = !!user;
  const rolesQuery = useRoles();
  const deptQuery = useDepartmentOptions();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const roleOptions = (rolesQuery.data?.items ?? []).map((r) => ({
    value: r.id,
    label: r.label,
  }));
  const deptOptions = (deptQuery.data ?? []).map((d) => ({
    value: d.id,
    label: d.name,
  }));

  const defaultValues = useMemo<FormValues>(
    () => ({
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
      password: '',
      phone: user?.phone ?? '',
      gender: user?.gender ?? '',
      date_of_birth: user?.date_of_birth ?? '',
      address: user?.address ?? '',
      department_id: user?.department_id ?? '',
      role_ids: user?.roles.map((r) => r.id) ?? [],
      is_active: user?.is_active ?? true,
    }),
    [user],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(isEdit ? editSchema : createSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) reset(defaultValues);
  }, [open, defaultValues, reset]);

  const pending = createUser.isPending || updateUser.isPending;

  const onSubmit = handleSubmit((values) => {
    if (isEdit && user) {
      const body: UpdateUserRequest = {
        first_name: values.first_name,
        last_name: values.last_name,
        phone: values.phone || null,
        gender: (values.gender as Gender) || null,
        date_of_birth: values.date_of_birth || null,
        address: values.address || null,
        department_id: values.department_id || null,
        is_active: values.is_active,
        role_ids: values.role_ids,
      };
      updateUser.mutate(
        { id: user.id, body },
        {
          onSuccess: () => {
            toast.success('User updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      const body: CreateUserRequest = {
        email: values.email,
        first_name: values.first_name,
        last_name: values.last_name,
        password: values.password,
        phone: values.phone || undefined,
        gender: (values.gender as Gender) || undefined,
        date_of_birth: values.date_of_birth || undefined,
        address: values.address || undefined,
        department_id: values.department_id || undefined,
        role_ids: values.role_ids,
        is_active: values.is_active,
      };
      createUser.mutate(body, {
        onSuccess: () => {
          toast.success('User created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create user', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit user' : 'New user'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update profile details and role assignments.'
              : 'Invite a new member and assign their roles.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="first_name" error={errors.first_name?.message}>
              <Input id="first_name" placeholder="Jane" invalid={!!errors.first_name} {...register('first_name')} />
            </Field>
            <Field label="Last name" htmlFor="last_name" error={errors.last_name?.message}>
              <Input id="last_name" placeholder="Doe" invalid={!!errors.last_name} {...register('last_name')} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                placeholder="jane@school.edu"
                disabled={isEdit}
                invalid={!!errors.email}
                {...register('email')}
              />
            </Field>
            <Field label="Phone" htmlFor="phone" error={errors.phone?.message}>
              <Input id="phone" placeholder="+1 555 000 1234" {...register('phone')} />
            </Field>
          </div>

          {!isEdit && (
            <Field label="Temporary password" htmlFor="password" error={errors.password?.message}>
              <Input
                id="password"
                type="password"
                placeholder="Minimum 8 characters"
                invalid={!!errors.password}
                {...register('password')}
              />
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gender">
              <Controller
                control={control}
                name="gender"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    emptyLabel="Unspecified"
                    placeholder="Select gender"
                    options={GENDERS.map((g) => ({ value: g, label: humanizeEnum(g) }))}
                  />
                )}
              />
            </Field>
            <Field label="Date of birth" htmlFor="date_of_birth">
              <Input id="date_of_birth" type="date" {...register('date_of_birth')} />
            </Field>
          </div>

          <Field label="Address" htmlFor="address" error={errors.address?.message}>
            <Input id="address" placeholder="Street, city" {...register('address')} />
          </Field>

          <Field label="Department" hint="Optional home department for staff.">
            <Controller
              control={control}
              name="department_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  emptyLabel="No department"
                  placeholder="Select department"
                  options={deptOptions}
                />
              )}
            />
          </Field>

          <Field label="Roles" error={errors.role_ids?.message}>
            <Controller
              control={control}
              name="role_ids"
              render={({ field }) => (
                <MultiChipSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={roleOptions}
                  emptyText="No roles available."
                />
              )}
            />
          </Field>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
            <div>
              <p className="text-sm font-medium">Active</p>
              <p className="text-xs text-muted-foreground">
                Inactive users cannot sign in.
              </p>
            </div>
            <Controller
              control={control}
              name="is_active"
              render={({ field }) => (
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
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
              {isEdit ? 'Save changes' : 'Create user'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
