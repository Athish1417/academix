import { useMemo, useState } from 'react';
import {
  UserCheck,
  MoreHorizontal,
  Plus,
  Trash2,
  Ban,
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
import { AssignmentDialog } from './AssignmentDialog';
import {
  useTransportAssignments,
  useCancelTransport,
  useDeleteTransportAssignment,
} from './hooks';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type {
  TransportAssignment,
  TransportAssignmentListParams,
  TransportAssignmentStatus,
} from '@/types/api';

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function TransportAssignmentsPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [assignOpen, setAssignOpen] = useState(false);
  const [toDelete, setToDelete] = useState<TransportAssignment | null>(null);

  const params = useMemo<TransportAssignmentListParams>(
    () => ({
      page,
      page_size: 10,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as TransportAssignmentStatus),
    }),
    [page, statusFilter],
  );

  const { data, isLoading, isFetching } = useTransportAssignments(params);
  const cancelMut = useCancelTransport();
  const deleteMut = useDeleteTransportAssignment();

  const canCreate = has(PERMISSIONS.transportAssignmentCreate);
  const canUpdate = has(PERMISSIONS.transportAssignmentUpdate);
  const canDelete = has(PERMISSIONS.transportAssignmentDelete);

  const handleCancel = (a: TransportAssignment) => {
    cancelMut.mutate(a.id, {
      onSuccess: () => toast.success('Assignment cancelled'),
      onError: (err) =>
        toast.error('Cancel failed', { description: getErrorMessage(err) }),
    });
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Assignment deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<TransportAssignment>[] = [
    {
      id: 'student',
      header: 'Student',
      cell: (a) => (
        <span className="font-medium text-foreground">
          {a.student?.full_name ?? '—'}
        </span>
      ),
    },
    {
      id: 'route',
      header: 'Route',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.route?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'stop',
      header: 'Stop',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.route_stop?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'start_date',
      header: 'Start date',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.start_date ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (a) => (
        <Badge variant={a.status === 'active' ? 'success' : 'secondary'}>
          {humanizeEnum(a.status)}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (a) => {
        const canCancel = canUpdate && a.status === 'active';
        if (!canCancel && !canDelete) return null;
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
                {canCancel && (
                  <DropdownMenuItem onSelect={() => handleCancel(a)}>
                    <Ban />
                    Cancel
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      destructive
                      onSelect={() => setToDelete(a)}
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
        title="Transport Assignments"
        description="Assign students to transport routes and track their status."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={() => setAssignOpen(true)}>
              <Plus className="size-4" />
              New assignment
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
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
            {STATUS_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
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
        onPageChange={setPage}
        rowKey={(a) => a.id}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={UserCheck}
            title="No transport assignments yet"
            description="Assign a student to a route to get started."
            action={
              canCreate ? (
                <Button variant="gradient" onClick={() => setAssignOpen(true)}>
                  <Plus className="size-4" />
                  New assignment
                </Button>
              ) : undefined
            }
          />
        }
      />

      <AssignmentDialog open={assignOpen} onOpenChange={setAssignOpen} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete assignment?"
        description={
          <>
            This will remove the transport assignment for{' '}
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
