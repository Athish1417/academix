import { useMemo, useState } from 'react';
import {
  UserSquare2,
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
import { humanizeEnum } from '@/modules/academics/form-kit';
import { DriverFormDialog } from './DriverFormDialog';
import { useDrivers, useDeleteDriver } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Driver, DriverListParams } from '@/types/api';

export function DriversListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [toDelete, setToDelete] = useState<Driver | null>(null);

  const params = useMemo<DriverListParams>(
    () => ({ page, page_size: 10, sort, search: search || undefined }),
    [page, sort, search],
  );

  const { data, isLoading, isFetching } = useDrivers(params);
  const deleteMut = useDeleteDriver();

  const canCreate = has(PERMISSIONS.driverCreate);
  const canUpdate = has(PERMISSIONS.driverUpdate);
  const canDelete = has(PERMISSIONS.driverDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (d: Driver) => {
    setEditing(d);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Driver deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Driver>[] = [
    {
      id: 'name',
      header: 'Driver',
      sortKey: 'name',
      cell: (d) => (
        <span className="font-medium text-foreground">{d.name}</span>
      ),
    },
    {
      id: 'license_number',
      header: 'License',
      cell: (d) => (
        <span className="text-sm text-muted-foreground">
          {d.license_number}
        </span>
      ),
    },
    {
      id: 'phone',
      header: 'Phone',
      cell: (d) => (
        <span className="text-sm text-muted-foreground">{d.phone ?? '—'}</span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (d) => (
        <Badge variant={d.status === 'active' ? 'success' : 'secondary'}>
          {humanizeEnum(d.status)}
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
        title="Drivers"
        description="Maintain driver records and licensing details."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New driver
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
        <Input
          placeholder="Search drivers…"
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
            icon={UserSquare2}
            title={search ? 'No matching drivers' : 'No drivers yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Add your first driver to assign vehicles.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New driver
                </Button>
              ) : undefined
            }
          />
        }
      />

      <DriverFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        driver={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete driver?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Drivers assigned to vehicles cannot be deleted.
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
