import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock } from 'lucide-react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useCreateRole, useUpdateRole, usePermissionCatalog } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import { resourceLabel } from '@/constants/roles';
import { cn } from '@/utils/cn';
import type { Permission, Role } from '@/types/api';

const schema = z.object({
  name: z
    .string()
    .min(2, 'Required')
    .regex(/^[a-z][a-z0-9_]*$/, 'Lowercase letters, numbers, underscores'),
  label: z.string().min(2, 'Required'),
  description: z.string().optional(),
  permission_ids: z.array(z.string()),
});

type FormValues = z.infer<typeof schema>;

export function RoleFormDialog({
  open,
  onOpenChange,
  role,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role?: Role | null;
}) {
  const isEdit = !!role;
  const catalog = usePermissionCatalog();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();

  const permissions = useMemo(() => catalog.data ?? [], [catalog.data]);
  const codeToId = useMemo(() => {
    const map = new Map<string, string>();
    permissions.forEach((p) => map.set(p.code, p.id));
    return map;
  }, [permissions]);

  const grouped = useMemo(() => groupByResource(permissions), [permissions]);

  const defaultValues = useMemo<FormValues>(() => {
    const ids = (role?.permissions ?? [])
      .map((code) => codeToId.get(code))
      .filter((id): id is string => !!id);
    return {
      name: role?.name ?? '',
      label: role?.label ?? '',
      description: role?.description ?? '',
      permission_ids: ids,
    };
  }, [role, codeToId]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  useEffect(() => {
    if (open) reset(defaultValues);
  }, [open, defaultValues, reset]);

  const pending = createRole.isPending || updateRole.isPending;

  const onSubmit = handleSubmit((values) => {
    if (isEdit && role) {
      updateRole.mutate(
        {
          id: role.id,
          body: {
            label: values.label,
            description: values.description || undefined,
            permission_ids: values.permission_ids,
          },
        },
        {
          onSuccess: () => {
            toast.success('Role updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createRole.mutate(
        {
          name: values.name,
          label: values.label,
          description: values.description || undefined,
          permission_ids: values.permission_ids,
        },
        {
          onSuccess: () => {
            toast.success('Role created');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Could not create role', {
              description: getErrorMessage(err),
            }),
        },
      );
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-hidden p-0">
        <div className="flex max-h-[88vh] flex-col">
          <DialogHeader className="border-b border-border p-6">
            <DialogTitle>{isEdit ? `Edit ${role?.label}` : 'New role'}</DialogTitle>
            <DialogDescription>
              Define a role and the permissions it grants.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={onSubmit}
            className="flex min-h-0 flex-1 flex-col"
            noValidate
          >
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name" className="flex items-center gap-1.5">
                    System name
                    {isEdit && <Lock className="size-3 text-muted-foreground" />}
                  </Label>
                  <Input
                    id="name"
                    placeholder="librarian"
                    disabled={isEdit}
                    className="font-mono"
                    invalid={!!errors.name}
                    {...register('name')}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">
                      {errors.name.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label">Display label</Label>
                  <Input
                    id="label"
                    placeholder="Librarian"
                    invalid={!!errors.label}
                    {...register('label')}
                  />
                  {errors.label && (
                    <p className="text-xs text-destructive">
                      {errors.label.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  placeholder="What can this role do?"
                  {...register('description')}
                />
              </div>

              <div className="space-y-3">
                <Controller
                  control={control}
                  name="permission_ids"
                  render={({ field }) => (
                    <PermissionPicker
                      grouped={grouped}
                      loading={catalog.isLoading}
                      selected={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
            </div>

            <DialogFooter className="border-t border-border p-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="submit" loading={pending} className="min-w-28">
                {isEdit ? 'Save changes' : 'Create role'}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PermissionPicker({
  grouped,
  loading,
  selected,
  onChange,
}: {
  grouped: [string, Permission[]][];
  loading: boolean;
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const selectedSet = new Set(selected);
  const total = grouped.reduce((n, [, perms]) => n + perms.length, 0);

  const toggle = (id: string) => {
    const next = new Set(selectedSet);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange([...next]);
  };

  const toggleGroup = (perms: Permission[], allOn: boolean) => {
    const next = new Set(selectedSet);
    perms.forEach((p) => (allOn ? next.delete(p.id) : next.add(p.id)));
    onChange([...next]);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <Label>Permissions</Label>
        <Badge variant="secondary">
          {selected.length} / {total} selected
        </Badge>
      </div>
      <div className="space-y-2.5">
        {grouped.map(([resource, perms]) => {
          const selectedCount = perms.filter((p) =>
            selectedSet.has(p.id),
          ).length;
          const allOn = selectedCount === perms.length;
          return (
            <div
              key={resource}
              className="rounded-xl border border-border bg-muted/20 p-3"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {resourceLabel(resource)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {selectedCount}/{perms.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleGroup(perms, allOn)}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {allOn ? 'Clear' : 'Select all'}
                </button>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {perms.map((p) => {
                  const checked = selectedSet.has(p.id);
                  return (
                    <label
                      key={p.id}
                      className={cn(
                        'flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-sm transition-colors',
                        checked
                          ? 'border-primary/40 bg-primary/5'
                          : 'border-transparent hover:bg-secondary',
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggle(p.id)}
                      />
                      <span className="flex-1">{p.label}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {p.action}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function groupByResource(permissions: Permission[]): [string, Permission[]][] {
  const map = new Map<string, Permission[]>();
  for (const p of permissions) {
    (map.get(p.resource) ?? map.set(p.resource, []).get(p.resource)!).push(p);
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}
