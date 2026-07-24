import { useMemo, useState } from 'react';
import {
  MoreHorizontal,
  Pencil,
  Plus,
  KeyRound,
  Power,
  RotateCcw,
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
import {
  useUsers,
  useDeleteUser,
  useSetUserActive,
  useRestoreUser,
  useRoles,
} from './hooks';
import { useDepartmentOptions } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuth } from '@/hooks/useAuth';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import { formatRelativeTime } from '@/utils/format';
import type { User, UserListParams } from '@/types/api';

type StatusFilter = 'all' | 'active' | 'inactive' | 'deleted';

const ALL = '__all__';

export function UsersListPage() {
  const { has } = usePermissions();
  const { user: current } = useAuth();

  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('-created_at');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [roleFilter, setRoleFilter] = useState<string>(ALL);
  const [deptFilter, setDeptFilter] = useState<string>(ALL);
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);

  const deletedView = statusFilter === 'deleted';

  const params = useMemo<UserListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      role: roleFilter === ALL ? undefined : roleFilter,
      department_id: deptFilter === ALL ? undefined : deptFilter,
      is_active:
        statusFilter === 'active'
          ? true
          : statusFilter === 'inactive'
            ? false
            : undefined,
      deleted: deletedView || undefined,
    }),
    [page, sort, search, roleFilter, deptFilter, statusFilter, deletedView],
  );

  const { data, isLoading, isFetching } = useUsers(params);
  const rolesQuery = useRoles();
  const deptQuery = useDepartmentOptions();
  const setActive = useSetUserActive();
  const restoreMutation = useRestoreUser();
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
    setActive.mutate(
      { id: user.id, active: !user.is_active },
      {
        onSuccess: () =>
          toast.success(user.is_active ? 'User deactivated' : 'User activated'),
        onError: (err) =>
          toast.error('Update failed', { description: getErrorMessage(err) }),
      },
    );
  };

  const restore = (user: User) => {
    restoreMutation.mutate(user.id, {
      onSuccess: () => toast.success('User restored'),
      onError: (err) =>
        toast.error('Restore failed', { description: getErrorMessage(err) }),
    });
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
          <UserAvatar name={u.full_name} src={u.profile_photo ?? u.avatar_url} />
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
      id: 'department',
      header: 'Department',
      cell: (u) => (
        <span className="text-sm text-muted-foreground">
          {u.department?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (u) =>
        deletedView ? (
          <Badge variant="secondary">
            <span className="size-1.5 rounded-full bg-destructive" />
            Deleted
          </Badge>
        ) : (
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
              {deletedView ? (
                canDelete ? (
                  <DropdownMenuItem onSelect={() => restore(u)}>
                    <RotateCcw />
                    Restore user
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem disabled>No actions</DropdownMenuItem>
                )
              ) : (
                <>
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
                      <DropdownMenuItem
                        disabled={u.id === current?.id}
                        onSelect={() => toggleActive(u)}
                      >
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
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const hasFilters =
    !!search ||
    statusFilter !== 'all' ||
    roleFilter !== ALL ||
    deptFilter !== ALL;

  const resetPage = () => setPage(1);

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
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="lg:max-w-xs lg:flex-1">
          <Input
            placeholder="Search by name or email…"
            leftIcon={<Search />}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              resetPage();
            }}
          />
        </div>
        <Select
          value={roleFilter}
          onValueChange={(v) => {
            setRoleFilter(v);
            resetPage();
          }}
        >
          <SelectTrigger className="lg:w-44">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All roles</SelectItem>
            {(rolesQuery.data?.items ?? []).map((r) => (
              <SelectItem key={r.id} value={r.name}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={deptFilter}
          onValueChange={(v) => {
            setDeptFilter(v);
            resetPage();
          }}
        >
          <SelectTrigger className="lg:w-48">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All departments</SelectItem>
            {(deptQuery.data ?? []).map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(v: StatusFilter) => {
            setStatusFilter(v);
            resetPage();
          }}
        >
          <SelectTrigger className="lg:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="deleted">Deleted</SelectItem>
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
          resetPage();
        }}
        onPageChange={setPage}
        rowKey={(u) => u.id}
        onRowClick={deletedView ? undefined : openDetail}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={UsersIcon}
            title={
              deletedView
                ? 'No deleted users'
                : hasFilters
                  ? 'No matching users'
                  : 'No users yet'
            }
            description={
              deletedView
                ? 'Deleted users will appear here and can be restored.'
                : hasFilters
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
      <UserFormDialog open={formOpen} onOpenChange={setFormOpen} user={editing} />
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
            from your institution. You can restore them later from the Deleted
            filter.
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
