import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  KeyRound,
  Lock,
  MoreHorizontal,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users as UsersIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toaster';
import { RoleFormDialog } from './RoleFormDialog';
import { useRoles, useDeleteRole } from './hooks';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import { staggerContainer, staggerItem } from '@/animations/variants';
import type { Role } from '@/types/api';

export function RolesListPage() {
  const { has } = usePermissions();
  const { data, isLoading } = useRoles();
  const deleteRole = useDeleteRole();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);

  const canCreate = has(PERMISSIONS.roleCreate);
  const canUpdate = has(PERMISSIONS.roleUpdate);
  const canDelete = has(PERMISSIONS.roleDelete);

  const roles = data?.items ?? [];

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (role: Role) => {
    setEditing(role);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    deleteRole.mutate(deleting.id, {
      onSuccess: () => {
        toast.success('Role deleted');
        setDeleting(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & Access"
        description="Bundle permissions into roles and assign them to your team."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New role
            </Button>
          )
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : roles.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No roles yet"
          description="Create your first role to start assigning permissions."
          action={
            canCreate ? (
              <Button variant="gradient" onClick={openCreate}>
                <Plus className="size-4" />
                New role
              </Button>
            ) : undefined
          }
        />
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {roles.map((role) => (
            <motion.div key={role.id} variants={staggerItem}>
              <RoleCard
                role={role}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onEdit={() => openEdit(role)}
                onDelete={() => setDeleting(role)}
              />
            </motion.div>
          ))}
        </motion.div>
      )}

      <RoleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        role={editing}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete role?"
        description={
          <>
            <span className="font-medium text-foreground">
              {deleting?.label}
            </span>{' '}
            will be permanently removed. System roles and roles assigned to
            users cannot be deleted.
          </>
        }
        confirmLabel="Delete"
        destructive
        loading={deleteRole.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function RoleCard({
  role,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: {
  role: Role;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const showMenu = canUpdate || canDelete;
  return (
    <Card className="group flex h-full flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ShieldCheck className="size-5" />
        </div>
        <div className="flex items-center gap-2">
          {role.is_system && (
            <Badge variant="outline">
              <Lock className="size-3" />
              System
            </Badge>
          )}
          {showMenu && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Role actions">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canUpdate && (
                  <DropdownMenuItem onSelect={onEdit}>
                    <Pencil />
                    Edit role
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      destructive
                      disabled={role.is_system}
                      onSelect={onDelete}
                    >
                      <Trash2 />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="mt-4 flex-1">
        <h3 className="text-base font-semibold">{role.label}</h3>
        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
          {role.name}
        </p>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
          {role.description || 'No description provided.'}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-4 border-t border-border pt-4 text-sm">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <KeyRound className="size-4" />
          <span className="font-medium text-foreground">
            {role.permissions.length}
          </span>
          perms
        </span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <UsersIcon className="size-4" />
          <span className="font-medium text-foreground">
            {role.user_count}
          </span>
          users
        </span>
      </div>
    </Card>
  );
}
