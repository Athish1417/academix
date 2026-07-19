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
import { humanizeEnum } from '@/modules/academics/form-kit';
import { HostelBuildingFormDialog } from './HostelBuildingFormDialog';
import { useHostelBuildings, useDeleteHostelBuilding } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { HostelBuilding, HostelBuildingListParams } from '@/types/api';

export function HostelBuildingsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HostelBuilding | null>(null);
  const [toDelete, setToDelete] = useState<HostelBuilding | null>(null);

  const params = useMemo<HostelBuildingListParams>(
    () => ({ page, page_size: 10, sort, search: search || undefined }),
    [page, sort, search],
  );

  const { data, isLoading, isFetching } = useHostelBuildings(params);
  const deleteMut = useDeleteHostelBuilding();

  const canCreate = has(PERMISSIONS.hostelBuildingCreate);
  const canUpdate = has(PERMISSIONS.hostelBuildingUpdate);
  const canDelete = has(PERMISSIONS.hostelBuildingDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (b: HostelBuilding) => {
    setEditing(b);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Hostel building deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<HostelBuilding>[] = [
    {
      id: 'name',
      header: 'Building',
      sortKey: 'name',
      cell: (b) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{b.name}</p>
          <p className="truncate text-xs text-muted-foreground">{b.code}</p>
        </div>
      ),
    },
    {
      id: 'gender',
      header: 'Gender',
      cell: (b) => <Badge variant="secondary">{humanizeEnum(b.gender)}</Badge>,
    },
    {
      id: 'monthly_fee',
      header: 'Monthly fee',
      cell: (b) => (
        <span className="text-sm text-muted-foreground">{b.monthly_fee}</span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (b) => (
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
                <DropdownMenuItem onSelect={() => openEdit(b)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(b)}>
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
        title="Hostel buildings"
        description="Residential blocks that hold floors, rooms and beds."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New building
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
        <Input
          placeholder="Search buildings…"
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
        rowKey={(b) => b.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Building2}
            title={search ? 'No matching buildings' : 'No hostel buildings yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first hostel building to organize accommodation.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New building
                </Button>
              ) : undefined
            }
          />
        }
      />

      <HostelBuildingFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        building={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete hostel building?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Buildings with floors, rooms or beds cannot be deleted.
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
