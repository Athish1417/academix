import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useCreateUser, useUpdateUser, useRoles } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import { cn } from '@/utils/cn';
import type { User } from '@/types/api';

const createSchema = z.object({
  full_name: z.string().min(2, 'Full name is required'),
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters'),
  phone: z.string().optional(),
  role_ids: z.array(z.string()).min(1, 'Select at least one role'),
  is_active: z.boolean(),
});

const editSchema = createSchema.partial({ password: true }).extend({
  email: z.string().email(),
});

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
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const roles = rolesQuery.data?.items ?? [];

  const defaultValues = useMemo<FormValues>(
    () => ({
      full_name: user?.full_name ?? '',
      email: user?.email ?? '',
      password: '',
      phone: user?.phone ?? '',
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
      updateUser.mutate(
        {
          id: user.id,
          body: {
            full_name: values.full_name,
            phone: values.phone || null,
            is_active: values.is_active,
            role_ids: values.role_ids,
          },
        },
        {
          onSuccess: () => {
            toast.success('User updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', {
              description: getErrorMessage(err),
            }),
        },
      );
    } else {
      createUser.mutate(
        {
          email: values.email,
          full_name: values.full_name,
          password: values.password,
          phone: values.phone || undefined,
          role_ids: values.role_ids,
          is_active: values.is_active,
        },
        {
          onSuccess: () => {
            toast.success('User created');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Could not create user', {
              description: getErrorMessage(err),
            }),
        },
      );
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit user' : 'New user'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update profile details and role assignments.'
              : 'Invite a new member and assign their roles.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="full_name">Full name</Label>
            <Input
              id="full_name"
              placeholder="Jane Doe"
              invalid={!!errors.full_name}
              {...register('full_name')}
            />
            {errors.full_name && (
              <p className="text-xs text-destructive">
                {errors.full_name.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="jane@school.edu"
                disabled={isEdit}
                invalid={!!errors.email}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                placeholder="+1 555 000 1234"
                {...register('phone')}
              />
            </div>
          </div>

          {!isEdit && (
            <div className="space-y-2">
              <Label htmlFor="password">Temporary password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Minimum 8 characters"
                invalid={!!errors.password}
                {...register('password')}
              />
              {errors.password && (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>Roles</Label>
            <Controller
              control={control}
              name="role_ids"
              render={({ field }) => (
                <div>
                  {rolesQuery.isLoading ? (
                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-7 w-20 rounded-full" />
                      ))}
                    </div>
                  ) : (
                    <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-lg border border-border bg-muted/30 p-2.5">
                      {roles.map((role) => {
                        const selected = field.value.includes(role.id);
                        return (
                          <button
                            type="button"
                            key={role.id}
                            onClick={() =>
                              field.onChange(
                                selected
                                  ? field.value.filter((v) => v !== role.id)
                                  : [...field.value, role.id],
                              )
                            }
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                              selected
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                            )}
                          >
                            {selected && <Check className="size-3" />}
                            {role.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            />
            {errors.role_ids && (
              <p className="text-xs text-destructive">
                {errors.role_ids.message}
              </p>
            )}
          </div>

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
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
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
