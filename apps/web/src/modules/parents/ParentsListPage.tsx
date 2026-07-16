import { useMemo, useState } from 'react';
import {
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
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
import { ParentFormDialog } from './ParentFormDialog';
import { useParents, useDeleteParent } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Parent, ParentListParams } from '@/types/api';

export function ParentsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Parent | null>(null);
  const [toDelete, setToDelete] = useState<Parent | null>(null);

  const params = useMemo<ParentListParams>(
    () => ({
      page,
      page_size: 10,
      sort: 'first_name',
      search: search || undefined,
    }),
    [page, search],
  );

  const { data, isLoading, isFetching } = useParents(params);
  const deleteMut = useDeleteParent();

  const canCreate = has(PERMISSIONS.parentCreate);
  const canUpdate = has(PERMISSIONS.parentUpdate);
  const canDelete = has(PERMISSIONS.parentDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p: Parent) => {
    setEditing(p);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Parent deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Parent>[] = [
    {
      id: 'name',
      header: 'Name',
      sortKey: 'first_name',
      cell: (p) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{p.full_name}</p>
          {p.email && (
            <p className="truncate text-xs text-muted-foreground">{p.email}</p>
          )}
        </div>
      ),
    },
    {
      id: 'phone',
      header: 'Phone',
      cell: (p) => (
        <span className="text-sm text-muted-foreground">{p.phone ?? '—'}</span>
      ),
    },
    {
      id: 'occupation',
      header: 'Occupation',
      cell: (p) => (
        <span className="text-sm text-muted-foreground">
          {p.occupation ?? '—'}
        </span>
      ),
    },
    {
      id: 'students',
      header: 'Students',
      cell: (p) => <Badge variant="secondary">{p.students.length}</Badge>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: (p) => (
        <Badge variant={p.is_active ? 'success' : 'secondary'}>
          {p.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (p) => (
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
                <DropdownMenuItem onSelect={() => openEdit(p)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(p)}>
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
        title="Parents & Guardians"
        description="Manage guardians and link them to their students."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New guardian
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
        <Input
          placeholder="Search guardians…"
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
        onPageChange={setPage}
        rowKey={(p) => p.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Users}
            title={search ? 'No matching guardians' : 'No guardians yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first guardian to link them to students.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New guardian
                </Button>
              ) : undefined
            }
          />
        }
      />

      <ParentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        parent={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete guardian?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.full_name}
            </span>
            .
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
