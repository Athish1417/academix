import { useMemo, useState } from 'react';
import {
  DoorClosed,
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
import { HostelRoomFormDialog } from './HostelRoomFormDialog';
import { useHostelRooms, useDeleteHostelRoom } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { HostelRoom, HostelRoomListParams } from '@/types/api';

export function HostelRoomsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('room_number');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HostelRoom | null>(null);
  const [toDelete, setToDelete] = useState<HostelRoom | null>(null);

  const params = useMemo<HostelRoomListParams>(
    () => ({ page, page_size: 10, sort, search: search || undefined }),
    [page, sort, search],
  );

  const { data, isLoading, isFetching } = useHostelRooms(params);
  const deleteMut = useDeleteHostelRoom();

  const canCreate = has(PERMISSIONS.hostelRoomCreate);
  const canUpdate = has(PERMISSIONS.hostelRoomUpdate);
  const canDelete = has(PERMISSIONS.hostelRoomDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (r: HostelRoom) => {
    setEditing(r);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Hostel room deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<HostelRoom>[] = [
    {
      id: 'room_number',
      header: 'Room',
      sortKey: 'room_number',
      cell: (r) => (
        <p className="truncate font-medium text-foreground">{r.room_number}</p>
      ),
    },
    {
      id: 'available_beds',
      header: 'Available beds',
      cell: (r) => (
        <span className="text-sm text-muted-foreground">
          {r.available_beds}
        </span>
      ),
    },
    {
      id: 'capacity',
      header: 'Capacity',
      cell: (r) => (
        <span className="text-sm text-muted-foreground">
          {r.capacity ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (r) => <Badge variant="secondary">{humanizeEnum(r.status)}</Badge>,
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (r) => (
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
                <DropdownMenuItem onSelect={() => openEdit(r)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(r)}>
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
        title="Hostel rooms"
        description="Rooms on a hostel floor."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New room
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
        <Input
          placeholder="Search rooms…"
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
        rowKey={(r) => r.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={DoorClosed}
            title={search ? 'No matching rooms' : 'No hostel rooms yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first room on a hostel floor.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New room
                </Button>
              ) : undefined
            }
          />
        }
      />

      <HostelRoomFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        room={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete hostel room?"
        description={
          <>
            This will remove room{' '}
            <span className="font-medium text-foreground">
              {toDelete?.room_number}
            </span>
            . Rooms with beds cannot be deleted.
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
