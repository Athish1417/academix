import { useMemo, useState } from 'react';
import {
  Building2,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTable, type Column } from '@/components/DataTable';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import { DepartmentFormDialog } from './DepartmentFormDialog';
import { DepartmentDetailDrawer } from './DepartmentDetailDrawer';
import {
  useDepartments,
  useDeleteDepartment,
  useForceDeleteDepartment,
  useSetDepartmentActive,
  useRestoreDepartment,
} from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Department, DepartmentListParams } from '@/types/api';

type StatusFilter = 'all' | 'active' | 'inactive' | 'deleted';

export function DepartmentsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [detail, setDetail] = useState<Department | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Department | null>(null);
  const [toForceDelete, setToForceDelete] = useState<Department | null>(null);

  const deletedView = statusFilter === 'deleted';

  const params = useMemo<DepartmentListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      is_active:
        statusFilter === 'active'
          ? true
          : statusFilter === 'inactive'
            ? false
            : undefined,
      deleted: deletedView || undefined,
    }),
    [page, sort, search, statusFilter, deletedView],
  );

  const { data, isLoading, isFetching } = useDepartments(params);
  const deleteMut = useDeleteDepartment();
  const forceDeleteMut = useForceDeleteDepartment();
  const setActive = useSetDepartmentActive();
  const restoreMut = useRestoreDepartment();

  const canCreate = has(PERMISSIONS.departmentCreate);
  const canUpdate = has(PERMISSIONS.departmentUpdate);
  const canDelete = has(PERMISSIONS.departmentDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (d: Department) => {
    setEditing(d);
    setFormOpen(true);
  };
  const openDetail = (d: Department) => {
    setDetail(d);
    setDetailOpen(true);
  };

  const toggleActive = (d: Department) => {
    setActive.mutate(
      { id: d.id, active: !d.is_active },
      {
        onSuccess: () =>
          toast.success(d.is_active ? 'Department deactivated' : 'Department activated'),
        onError: (err) =>
          toast.error('Update failed', { description: getErrorMessage(err) }),
      },
    );
  };

  const restore = (d: Department) => {
    restoreMut.mutate(d.id, {
      onSuccess: () => toast.success('Department restored'),
      onError: (err) =>
        toast.error('Restore failed', { description: getErrorMessage(err) }),
    });
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    const target = toDelete;
    deleteMut.mutate(target.id, {
      onSuccess: () => {
        toast.success('Department deleted');
        setToDelete(null);
      },
      onError: (err) => {
        const message = getErrorMessage(err);
        setToDelete(null);
        // Active users block deletion — offer a force option.
        if (/active user/i.test(message)) {
          setToForceDelete(target);
        } else {
          toast.error('Delete failed', { description: message });
        }
      },
    });
  };

  const confirmForceDelete = () => {
    if (!toForceDelete) return;
    forceDeleteMut.mutate(toForceDelete.id, {
      onSuccess: () => {
        toast.success('Department deleted');
        setToForceDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Department>[] = [
    {
      id: 'name',
      header: 'Department',
      sortKey: 'name',
      cell: (d) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{d.name}</p>
          <p className="truncate text-xs text-muted-foreground">{d.code}</p>
        </div>
      ),
    },
    {
      id: 'head',
      header: 'Head teacher',
      cell: (d) => (
        <span className="text-sm text-muted-foreground">
          {d.head_teacher?.full_name ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (d) =>
        deletedView ? (
          <Badge variant="secondary">
            <span className="size-1.5 rounded-full bg-destructive" />
            Deleted
          </Badge>
        ) : (
          <Badge variant={d.is_active ? 'success' : 'secondary'}>
            {d.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (d) => (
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
                  <DropdownMenuItem onSelect={() => restore(d)}>
                    <RotateCcw />
                    Restore department
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem disabled>No actions</DropdownMenuItem>
                )
              ) : (
                <>
                  <DropdownMenuItem onSelect={() => openDetail(d)}>
                    <Eye />
                    View details
                  </DropdownMenuItem>
                  {canUpdate && (
                    <>
                      <DropdownMenuItem onSelect={() => openEdit(d)}>
                        <Pencil />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => toggleActive(d)}>
                        <Power />
                        {d.is_active ? 'Deactivate' : 'Activate'}
                      </DropdownMenuItem>
                    </>
                  )}
                  {canDelete && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => setToDelete(d)}>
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

  const hasFilters = !!search || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Group subjects, programs and teaching staff into departments."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New department
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search departments…"
            leftIcon={<Search />}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(v: StatusFilter) => {
            setStatusFilter(v);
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
          setPage(1);
        }}
        onPageChange={setPage}
        rowKey={(d) => d.id}
        onRowClick={deletedView ? undefined : openDetail}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Building2}
            title={
              deletedView
                ? 'No deleted departments'
                : hasFilters
                  ? 'No matching departments'
                  : 'No departments yet'
            }
            description={
              deletedView
                ? 'Deleted departments will appear here and can be restored.'
                : hasFilters
                  ? 'Try adjusting your search or filters.'
                  : 'Create your first department to organize academics.'
            }
            action={
              canCreate && !hasFilters ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New department
                </Button>
              ) : undefined
            }
          />
        }
      />

      <DepartmentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        department={editing}
      />
      <DepartmentDetailDrawer
        departmentId={detail?.id ?? null}
        fallback={detail}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete department?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">{toDelete?.name}</span>
            . Departments with subjects, programs or teachers cannot be deleted.
          </>
        }
        confirmLabel="Delete"
        destructive
        loading={deleteMut.isPending}
        onConfirm={confirmDelete}
      />
      <ConfirmDialog
        open={!!toForceDelete}
        onOpenChange={(o) => !o && setToForceDelete(null)}
        title="Force delete department?"
        description={
          <>
            <span className="font-medium text-foreground">
              {toForceDelete?.name}
            </span>{' '}
            still has active users. Deleting will unlink those users from the
            department. This can be restored later.
          </>
        }
        confirmLabel="Force delete"
        destructive
        loading={forceDeleteMut.isPending}
        onConfirm={confirmForceDelete}
      />
    </div>
  );
}
