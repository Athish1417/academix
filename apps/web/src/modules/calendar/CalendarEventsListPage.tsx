import { useMemo, useState } from 'react';
import {
  CalendarDays,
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
import { CalendarEventFormDialog } from './CalendarEventFormDialog';
import { useCalendarEvents, useDeleteCalendarEvent } from './hooks';
import { useOperationsEnums } from '@/modules/academics/lookups';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type {
  CalendarEvent,
  CalendarEventListParams,
  CalendarEventType,
} from '@/types/api';

export function CalendarEventsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [toDelete, setToDelete] = useState<CalendarEvent | null>(null);

  const enums = useOperationsEnums();

  const params = useMemo<CalendarEventListParams>(
    () => ({
      page,
      page_size: 10,
      sort: '-start_date',
      search: search || undefined,
      event_type:
        typeFilter === 'all' ? undefined : (typeFilter as CalendarEventType),
    }),
    [page, search, typeFilter],
  );

  const { data, isLoading, isFetching } = useCalendarEvents(params);
  const deleteMut = useDeleteCalendarEvent();

  const canCreate = has(PERMISSIONS.calendarCreate);
  const canUpdate = has(PERMISSIONS.calendarUpdate);
  const canDelete = has(PERMISSIONS.calendarDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (e: CalendarEvent) => {
    setEditing(e);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Event deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<CalendarEvent>[] = [
    {
      id: 'title',
      header: 'Title',
      sortKey: 'title',
      cell: (e) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{e.title}</p>
        </div>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      cell: (e) => (
        <Badge variant="outline">{humanizeEnum(e.event_type)}</Badge>
      ),
    },
    {
      id: 'date',
      header: 'Date',
      cell: (e) => (
        <span className="text-sm text-muted-foreground">
          {e.start_date + (e.end_date ? ` → ${e.end_date}` : '')}
        </span>
      ),
    },
    {
      id: 'holiday',
      header: 'Holiday',
      cell: (e) => (
        <Badge variant={e.is_holiday ? 'warning' : 'secondary'}>
          {e.is_holiday ? 'Holiday' : '—'}
        </Badge>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (e) => (
        <Badge variant={e.is_active ? 'success' : 'secondary'}>
          {e.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (e) => (
        <div onClick={(ev) => ev.stopPropagation()} className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              {canUpdate && (
                <DropdownMenuItem onSelect={() => openEdit(e)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(e)}>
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
        title="Academic Calendar"
        description="Holidays, events and activities across the year."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New event
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search events…"
            leftIcon={<Search />}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="sm:w-48">
          <Select
            value={typeFilter}
            onValueChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {(enums.data?.calendar_event_types ?? []).map((t) => (
                <SelectItem key={t} value={t}>
                  {humanizeEnum(t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={data?.items ?? []}
        loading={isLoading || (isFetching && !data)}
        meta={data?.meta}
        onPageChange={setPage}
        rowKey={(e) => e.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={CalendarDays}
            title={search ? 'No matching events' : 'No events yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first calendar event to plan the year.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New event
                </Button>
              ) : undefined
            }
          />
        }
      />

      <CalendarEventFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        event={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete event?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.title}
            </span>{' '}
            from the calendar.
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
