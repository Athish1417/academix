import { useMemo, useState } from 'react';
import {
  Layers,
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
import { HostelFloorFormDialog } from './HostelFloorFormDialog';
import { useHostelFloors, useDeleteHostelFloor } from './hooks';
import { useHostelBuildingOptions } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { HostelFloor, HostelFloorListParams } from '@/types/api';

export function HostelFloorsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [buildingFilter, setBuildingFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HostelFloor | null>(null);
  const [toDelete, setToDelete] = useState<HostelFloor | null>(null);

  const buildings = useHostelBuildingOptions();

  const params = useMemo<HostelFloorListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      hostel_building_id: buildingFilter === 'all' ? undefined : buildingFilter,
    }),
    [page, sort, search, buildingFilter],
  );

  const { data, isLoading, isFetching } = useHostelFloors(params);
  const deleteMut = useDeleteHostelFloor();

  const canCreate = has(PERMISSIONS.hostelBuildingCreate);
  const canUpdate = has(PERMISSIONS.hostelBuildingUpdate);
  const canDelete = has(PERMISSIONS.hostelBuildingDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (f: HostelFloor) => {
    setEditing(f);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Hostel floor deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<HostelFloor>[] = [
    {
      id: 'name',
      header: 'Floor',
      sortKey: 'name',
      cell: (f) => (
        <p className="truncate font-medium text-foreground">{f.name}</p>
      ),
    },
    {
      id: 'building',
      header: 'Building',
      cell: (f) => (
        <span className="text-sm text-muted-foreground">
          {f.hostel_building?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'floor_number',
      header: 'Floor number',
      cell: (f) => (
        <span className="text-sm text-muted-foreground">{f.floor_number}</span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (f) => (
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
                <DropdownMenuItem onSelect={() => openEdit(f)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(f)}>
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
        title="Hostel floors"
        description="Floors within a hostel building."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New floor
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search floors…"
            leftIcon={<Search />}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={buildingFilter}
          onValueChange={(v) => {
            setBuildingFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="All buildings" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All buildings</SelectItem>
            {(buildings.data ?? []).map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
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
        rowKey={(f) => f.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Layers}
            title={search ? 'No matching floors' : 'No hostel floors yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first floor within a hostel building.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New floor
                </Button>
              ) : undefined
            }
          />
        }
      />

      <HostelFloorFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        floor={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete hostel floor?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Floors with rooms cannot be deleted.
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
