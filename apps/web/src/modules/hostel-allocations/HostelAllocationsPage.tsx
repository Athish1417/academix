import { useMemo, useState } from 'react';
import {
  LogOut,
  MoreHorizontal,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTable, type Column } from '@/components/DataTable';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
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
import { HostelAllocationFormDialog } from './HostelAllocationFormDialog';
import {
  useHostelAllocations,
  useDeleteHostelAllocation,
  useVacateHostelAllocation,
} from './hooks';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type {
  HostelAllocation,
  HostelAllocationListParams,
  HostelAllocationStatus,
} from '@/types/api';

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'vacated', label: 'Vacated' },
];

export function HostelAllocationsPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('-allocated_date');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<HostelAllocation | null>(null);

  const params = useMemo<HostelAllocationListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as HostelAllocationStatus),
    }),
    [page, sort, statusFilter],
  );

  const { data, isLoading, isFetching } = useHostelAllocations(params);
  const deleteMut = useDeleteHostelAllocation();
  const vacateMut = useVacateHostelAllocation();

  const canCreate = has(PERMISSIONS.hostelAllocationCreate);
  const canUpdate = has(PERMISSIONS.hostelAllocationUpdate);
  const canDelete = has(PERMISSIONS.hostelAllocationDelete);

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Allocation deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const vacate = (al: HostelAllocation) => {
    vacateMut.mutate(al.id, {
      onSuccess: () => toast.success('Bed vacated'),
      onError: (err) =>
        toast.error('Vacate failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<HostelAllocation>[] = [
    {
      id: 'student',
      header: 'Student',
      cell: (al) => (
        <p className="truncate font-medium text-foreground">
          {al.student?.full_name ?? '—'}
        </p>
      ),
    },
    {
      id: 'bed',
      header: 'Bed',
      cell: (al) => (
        <span className="text-sm text-muted-foreground">
          {al.hostel_bed?.bed_number ?? '—'}
        </span>
      ),
    },
    {
      id: 'allocated_date',
      header: 'Allocated date',
      cell: (al) => (
        <span className="text-sm text-muted-foreground">
          {al.allocated_date ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (al) => (
        <Badge variant={al.status === 'active' ? 'success' : 'secondary'}>
          {humanizeEnum(al.status)}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (al) => {
        const canVacate = canUpdate && al.status === 'active';
        if (!canVacate && !canDelete) return null;
        return (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex justify-end"
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                {canVacate && (
                  <DropdownMenuItem onSelect={() => vacate(al)}>
                    <LogOut />
                    Vacate
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <>
                    {canVacate && <DropdownMenuSeparator />}
                    <DropdownMenuItem
                      destructive
                      onSelect={() => setToDelete(al)}
                    >
                      <Trash2 />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hostel allocations"
        description="Assign students to hostel beds and track occupancy."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={() => setFormOpen(true)}>
              <Plus className="size-4" />
              New allocation
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
            {STATUS_FILTERS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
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
        rowKey={(al) => al.id}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={UserCheck}
            title="No allocations yet"
            description="Assign a student to an available hostel bed to get started."
            action={
              canCreate ? (
                <Button variant="gradient" onClick={() => setFormOpen(true)}>
                  <Plus className="size-4" />
                  New allocation
                </Button>
              ) : undefined
            }
          />
        }
      />

      <HostelAllocationFormDialog open={formOpen} onOpenChange={setFormOpen} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete allocation?"
        description={
          <>
            This will remove the allocation for{' '}
            <span className="font-medium text-foreground">
              {toDelete?.student?.full_name ?? 'this student'}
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
