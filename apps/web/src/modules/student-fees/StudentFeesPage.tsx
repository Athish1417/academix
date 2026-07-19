import { useMemo, useState } from 'react';
import { MoreHorizontal, Plus, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTable, type Column } from '@/components/DataTable';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useFinanceEnums } from '@/modules/academics/lookups';
import { AssignmentFormDialog } from './AssignmentFormDialog';
import { StudentFeeDrawer } from './StudentFeeDrawer';
import { useStudentFees } from './hooks';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { formatCurrency } from '@/utils/format';
import type {
  FeeAssignmentStatus,
  StudentFeeAssignment,
  StudentFeeAssignmentListParams,
} from '@/types/api';

function assignmentBadge(status: FeeAssignmentStatus): BadgeProps['variant'] {
  switch (status) {
    case 'paid':
      return 'success';
    case 'partial':
      return 'info';
    case 'overdue':
      return 'destructive';
    case 'cancelled':
      return 'secondary';
    default:
      return 'warning';
  }
}

export function StudentFeesPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('-created_at');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [drawerId, setDrawerId] = useState<string | null>(null);

  const enums = useFinanceEnums();

  const params = useMemo<StudentFeeAssignmentListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as FeeAssignmentStatus),
    }),
    [page, sort, statusFilter],
  );

  const { data, isLoading, isFetching } = useStudentFees(params);

  const canCreate = has(PERMISSIONS.feeAssignmentCreate);
  const canPay = has(PERMISSIONS.paymentCreate);

  const openView = (a: StudentFeeAssignment) => setDrawerId(a.id);

  const columns: Column<StudentFeeAssignment>[] = [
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
      id: 'structure',
      header: 'Structure',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.fee_structure?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'net',
      header: 'Net',
      cell: (a) => (
        <span className="text-sm font-medium text-foreground">
          {formatCurrency(a.net_amount)}
        </span>
      ),
    },
    {
      id: 'paid',
      header: 'Paid',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {formatCurrency(a.amount_paid)}
        </span>
      ),
    },
    {
      id: 'balance',
      header: 'Balance',
      cell: (a) => (
        <span className="text-sm font-medium text-foreground">
          {formatCurrency(a.balance)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (a) => (
        <Badge variant={assignmentBadge(a.status)}>
          {humanizeEnum(a.status)}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (a) => (
        <div onClick={(e) => e.stopPropagation()} className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => openView(a)}>
                <Wallet />
                View / Pay
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Fees"
        description="Assign fee structures to students and record payments."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={() => setFormOpen(true)}>
              <Plus className="size-4" />
              New assignment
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
          <SelectTrigger className="sm:w-48">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {(enums.data?.fee_assignment_statuses ?? []).map((s) => (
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
        rowKey={(a) => a.id}
        onRowClick={openView}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Wallet}
            title={
              statusFilter !== 'all'
                ? 'No matching assignments'
                : 'No fee assignments yet'
            }
            description={
              statusFilter !== 'all'
                ? 'Try a different status filter.'
                : 'Assign a fee structure to a student to get started.'
            }
            action={
              canCreate && statusFilter === 'all' ? (
                <Button variant="gradient" onClick={() => setFormOpen(true)}>
                  <Plus className="size-4" />
                  New assignment
                </Button>
              ) : undefined
            }
          />
        }
      />

      <AssignmentFormDialog open={formOpen} onOpenChange={setFormOpen} />
      <StudentFeeDrawer
        assignmentId={drawerId}
        open={!!drawerId}
        onOpenChange={(o) => !o && setDrawerId(null)}
        canPay={canPay}
      />
    </div>
  );
}
