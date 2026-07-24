import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarDays,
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
import { AcademicYearFormDialog } from './AcademicYearFormDialog';
import { AcademicYearDetailDrawer } from './AcademicYearDetailDrawer';
import {
  useAcademicYears,
  useDeleteAcademicYear,
  useSetAcademicYearActive,
  useRestoreAcademicYear,
  useSetCurrentAcademicYear,
} from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import { formatDate } from '@/utils/format';
import type { AcademicYear, AcademicYearListParams } from '@/types/api';

type StatusFilter = 'all' | 'active' | 'inactive' | 'deleted';

export function AcademicYearsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('-start_date');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicYear | null>(null);
  const [detail, setDetail] = useState<AcademicYear | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [toDelete, setToDelete] = useState<AcademicYear | null>(null);

  const deletedView = statusFilter === 'deleted';

  const params = useMemo<AcademicYearListParams>(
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

  const { data, isLoading, isFetching } = useAcademicYears(params);
  const deleteMut = useDeleteAcademicYear();
  const setActive = useSetAcademicYearActive();
  const restoreMut = useRestoreAcademicYear();
  const setCurrentMut = useSetCurrentAcademicYear();

  const canCreate = has(PERMISSIONS.calendarCreate);
  const canUpdate = has(PERMISSIONS.calendarUpdate);
  const canDelete = has(PERMISSIONS.calendarDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (y: AcademicYear) => {
    setEditing(y);
    setFormOpen(true);
  };
  const openDetail = (y: AcademicYear) => {
    setDetail(y);
    setDetailOpen(true);
  };

  const toggleActive = (y: AcademicYear) => {
    setActive.mutate(
      { id: y.id, active: !y.is_active },
      {
        onSuccess: () =>
          toast.success(
            y.is_active ? 'Academic year deactivated' : 'Academic year activated',
          ),
        onError: (err) =>
          toast.error('Update failed', { description: getErrorMessage(err) }),
      },
    );
  };

  const restore = (y: AcademicYear) => {
    restoreMut.mutate(y.id, {
      onSuccess: () => toast.success('Academic year restored'),
      onError: (err) =>
        toast.error('Restore failed', { description: getErrorMessage(err) }),
    });
  };

  const setCurrent = (y: AcademicYear) => {
    setCurrentMut.mutate(y.id, {
      onSuccess: () => toast.success(`${y.name} is now the current year`),
      onError: (err) =>
        toast.error('Update failed', { description: getErrorMessage(err) }),
    });
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Academic year deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<AcademicYear>[] = [
    {
      id: 'name',
      header: 'Name',
      sortKey: 'name',
      cell: (y) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{y.name}</p>
          {y.code && (
            <p className="truncate text-xs text-muted-foreground">{y.code}</p>
          )}
        </div>
      ),
    },
    {
      id: 'start',
      header: 'Start',
      cell: (y) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(y.start_date)}
        </span>
      ),
    },
    {
      id: 'end',
      header: 'End',
      cell: (y) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(y.end_date)}
        </span>
      ),
    },
    {
      id: 'current',
      header: 'Current',
      cell: (y) =>
        y.is_current ? (
          <Badge variant="success">
            <CalendarCheck />
            Current
          </Badge>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (y) =>
        deletedView ? (
          <Badge variant="secondary">
            <span className="size-1.5 rounded-full bg-destructive" />
            Deleted
          </Badge>
        ) : (
          <Badge variant={y.is_active ? 'success' : 'secondary'}>
            {y.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (y) => (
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
                  <DropdownMenuItem onSelect={() => restore(y)}>
                    <RotateCcw />
                    Restore
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem disabled>No actions</DropdownMenuItem>
                )
              ) : (
                <>
                  <DropdownMenuItem onSelect={() => openDetail(y)}>
                    <Eye />
                    View details
                  </DropdownMenuItem>
                  {canUpdate && (
                    <>
                      <DropdownMenuItem onSelect={() => openEdit(y)}>
                        <Pencil />
                        Edit
                      </DropdownMenuItem>
                      {!y.is_current && y.is_active && (
                        <DropdownMenuItem onSelect={() => setCurrent(y)}>
                          <CalendarCheck />
                          Set as current
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onSelect={() => toggleActive(y)}>
                        <Power />
                        {y.is_active ? 'Deactivate' : 'Activate'}
                      </DropdownMenuItem>
                    </>
                  )}
                  {canDelete && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => setToDelete(y)}>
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
        title="Academic Years"
        description="Define the academic years your institution operates in."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New academic year
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search academic years…"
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
        rowKey={(y) => y.id}
        onRowClick={deletedView ? undefined : openDetail}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={CalendarDays}
            title={
              deletedView
                ? 'No deleted academic years'
                : hasFilters
                  ? 'No matching academic years'
                  : 'No academic years yet'
            }
            description={
              deletedView
                ? 'Deleted academic years will appear here and can be restored.'
                : hasFilters
                  ? 'Try adjusting your search or filters.'
                  : 'Create your first academic year to organize the calendar.'
            }
            action={
              canCreate && !hasFilters ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New academic year
                </Button>
              ) : undefined
            }
          />
        }
      />

      <AcademicYearFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        academicYear={editing}
      />
      <AcademicYearDetailDrawer
        academicYearId={detail?.id ?? null}
        fallback={detail}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete academic year?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">{toDelete?.name}</span>
            . You can restore it later from the Deleted filter.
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
