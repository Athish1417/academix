import { useMemo, useState } from 'react';
import {
  BedDouble,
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
import { humanizeEnum } from '@/modules/academics/form-kit';
import { HostelBedFormDialog } from './HostelBedFormDialog';
import { useHostelBeds, useDeleteHostelBed } from './hooks';
import { useFacilitiesEnums } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { HostelBed, HostelBedListParams, BedStatus } from '@/types/api';

export function HostelBedsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('bed_number');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HostelBed | null>(null);
  const [toDelete, setToDelete] = useState<HostelBed | null>(null);

  const facilities = useFacilitiesEnums();

  const params = useMemo<HostelBedListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      status: statusFilter === 'all' ? undefined : (statusFilter as BedStatus),
    }),
    [page, sort, search, statusFilter],
  );

  const { data, isLoading, isFetching } = useHostelBeds(params);
  const deleteMut = useDeleteHostelBed();

  const canCreate = has(PERMISSIONS.hostelRoomCreate);
  const canUpdate = has(PERMISSIONS.hostelRoomUpdate);
  const canDelete = has(PERMISSIONS.hostelRoomDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (b: HostelBed) => {
    setEditing(b);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Hostel bed deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<HostelBed>[] = [
    {
      id: 'bed_number',
      header: 'Bed',
      sortKey: 'bed_number',
      cell: (b) => (
        <p className="truncate font-medium text-foreground">{b.bed_number}</p>
      ),
    },
    {
      id: 'room',
      header: 'Room',
      cell: (b) => (
        <span className="text-sm text-muted-foreground">
          {b.hostel_room?.room_number ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (b) => (
        <Badge variant={b.status === 'available' ? 'success' : 'secondary'}>
          {humanizeEnum(b.status)}
        </Badge>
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
        title="Hostel beds"
        description="Beds within a hostel room."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New bed
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search beds…"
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
          onValueChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {(facilities.data?.bed_statuses ?? []).map((s) => (
              <SelectItem key={s} value={s}>
                {humanizeEnum(s)}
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
        rowKey={(b) => b.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={BedDouble}
            title={search ? 'No matching beds' : 'No hostel beds yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first bed within a hostel room.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New bed
                </Button>
              ) : undefined
            }
          />
        }
      />

      <HostelBedFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        bed={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete hostel bed?"
        description={
          <>
            This will remove bed{' '}
            <span className="font-medium text-foreground">
              {toDelete?.bed_number}
            </span>
            . Beds with active allocations cannot be deleted.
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
