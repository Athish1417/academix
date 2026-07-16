import { useMemo, useState } from 'react';
import {
  MoreHorizontal,
  Pencil,
  Plus,
  KeyRound,
  Power,
  Search,
  Trash2,
  UserCog,
  Users as UsersIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTable, type Column } from '@/components/DataTable';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toaster';
import { UserFormDialog } from './UserFormDialog';
import { UserDetailDrawer } from './UserDetailDrawer';
import { ResetPasswordDialog } from './ResetPasswordDialog';
import { useUsers, useUpdateUser, useDeleteUser } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuth } from '@/hooks/useAuth';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import { formatRelativeTime } from '@/utils/format';
import type { User, UserListParams } from '@/types/api';

type ActiveFilter = 'all' | 'active' | 'inactive';

export function UsersListPage() {
  const { has } = usePermissions();
  const { user: current } = useAuth();

  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('-created_at');
  const [searchInput, setSearchInput] = useState('');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);

  const params = useMemo<UserListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      is_active:
        activeFilter === 'all' ? undefined : activeFilter === 'active',
    }),
    [page, sort, search, activeFilter],
  );

  const { data, isLoading, isFetching } = useUsers(params);
  const updateUser = useUpdateUser();
  const deleteMutation = useDeleteUser();

  const canCreate = has(PERMISSIONS.userCreate);
  const canUpdate = has(PERMISSIONS.userUpdate);
  const canDelete = has(PERMISSIONS.userDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (user: User) => {
    setEditing(user);
    setFormOpen(true);
  };
  const openDetail = (user: User) => {
    setDetailUser(user);
    setDetailOpen(true);
  };

  const toggleActive = (user: User) => {
    updateUser.mutate(
      { id: user.id, body: { is_active: !user.is_active } },
      {
        onSuccess: () =>
          toast.success(
            user.is_active ? 'User deactivated' : 'User activated',
          ),
        onError: (err) =>
          toast.error('Update failed', { description: getErrorMessage(err) }),
      },
    );
  };

  const confirmDelete = () => {
    if (!deleteUser) return;
    deleteMutation.mutate(deleteUser.id, {
      onSuccess: () => {
        toast.success('User deleted');
        setDeleteUser(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<User>[] = [
    {
      id: 'user',
      header: 'User',
      sortKey: 'full_name',
      cell: (u) => (
        <div className="flex items-center gap-3">
          <UserAvatar name={u.full_name} src={u.avatar_url} />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {u.full_name}
            </p>
            <p className="truncate text-xs text-muted-foreground">{u.email}</p>
          </div>
        </div>
      ),
    },
    {
      id: 'roles',
      header: 'Roles',
      cell: (u) => (
        <div className="flex max-w-[220px] flex-wrap gap-1">
          {u.roles.length === 0 && (
            <span className="text-xs text-muted-foreground">—</span>
          )}
          {u.roles.slice(0, 2).map((r) => (
            <Badge key={r.id} variant="outline">
              {r.label}
            </Badge>
          ))}
          {u.roles.length > 2 && (
            <Badge variant="secondary">+{u.roles.length - 2}</Badge>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (u) => (
        <Badge variant={u.is_active ? 'success' : 'secondary'}>
          <span
            className={`size-1.5 rounded-full ${u.is_active ? 'bg-success' : 'bg-muted-foreground'}`}
          />
          {u.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'last_login',
      header: 'Last login',
      sortKey: 'last_login_at',
      cell: (u) => (
        <span className="text-sm text-muted-foreground">
          {formatRelativeTime(u.last_login_at)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (u) => (
        <div onClick={(e) => e.stopPropagation()} className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => openDetail(u)}>
                <UserCog />
                View details
              </DropdownMenuItem>
              {canUpdate && (
                <>
                  <DropdownMenuItem onSelect={() => openEdit(u)}>
                    <Pencil />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setResetUser(u)}>
                    <KeyRound />
                    Reset password
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => toggleActive(u)}>
                    <Power />
                    {u.is_active ? 'Deactivate' : 'Activate'}
                  </DropdownMenuItem>
                </>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    destructive
                    disabled={u.id === current?.id}
                    onSelect={() => setDeleteUser(u)}
                  >
                    <Trash2 />
                    Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const hasFilters = !!search || activeFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Manage members, their roles, and access across your institution."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New user
            </Button>
          )
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search by name or email…"
            leftIcon={<Search />}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={activeFilter}
          onValueChange={(v: ActiveFilter) => {
            setActiveFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={data?.items ?? []}
        loading={isLoading || (isFetching && !data)}
        meta={data?.meta}
        sort={sort}
        onSortChange={(s) => {
          setSort(s);
          setPage(1);
        }}
        onPageChange={setPage}
        rowKey={(u) => u.id}
        onRowClick={openDetail}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={UsersIcon}
            title={hasFilters ? 'No matching users' : 'No users yet'}
            description={
              hasFilters
                ? 'Try adjusting your search or filters.'
                : 'Get started by inviting your first team member.'
            }
            action={
              canCreate && !hasFilters ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New user
                </Button>
              ) : undefined
            }
          />
        }
      />

      {/* Dialogs & drawers */}
      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editing}
      />
      <ResetPasswordDialog
        open={!!resetUser}
        onOpenChange={(o) => !o && setResetUser(null)}
        user={resetUser}
      />
      <UserDetailDrawer
        userId={detailUser?.id ?? null}
        fallback={detailUser}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
      <ConfirmDialog
        open={!!deleteUser}
        onOpenChange={(o) => !o && setDeleteUser(null)}
        title="Delete user?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {deleteUser?.full_name}
            </span>{' '}
            from your institution. This action can be reversed by an
            administrator.
          </>
        }
        confirmLabel="Delete"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
