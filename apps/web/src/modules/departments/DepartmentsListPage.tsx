import { useMemo, useState } from 'react';
import {
  Building2,
  MoreHorizontal,
  Pencil,
  Plus,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toaster';
import { DepartmentFormDialog } from './DepartmentFormDialog';
import { useDepartments, useDeleteDepartment } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Department, DepartmentListParams } from '@/types/api';

export function DepartmentsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [toDelete, setToDelete] = useState<Department | null>(null);

  const params = useMemo<DepartmentListParams>(
    () => ({ page, page_size: 10, sort, search: search || undefined }),
    [page, sort, search],
  );

  const { data, isLoading, isFetching } = useDepartments(params);
  const deleteMut = useDeleteDepartment();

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

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Department deleted');
        setToDelete(null);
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
      cell: (d) => (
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
              {canUpdate && (
                <DropdownMenuItem onSelect={() => openEdit(d)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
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
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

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

      <div className="sm:max-w-xs">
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
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Building2}
            title={search ? 'No matching departments' : 'No departments yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first department to organize academics.'
            }
            action={
              canCreate && !search ? (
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
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete department?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Departments with subjects, programs or teachers cannot be deleted.
          </>
        }
        confirmLabel="Delete"
        destructive
        loading={deleteMut.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
