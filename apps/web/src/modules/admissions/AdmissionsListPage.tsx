import { useMemo, useState } from 'react';
import {
  ClipboardList,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Eye,
  Check,
  X,
  GraduationCap,
  Ban,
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
import { useAcademicsEnums } from '@/modules/academics/lookups';
import { AdmissionFormDialog } from './AdmissionFormDialog';
import { EnrollAdmissionDialog } from './EnrollAdmissionDialog';
import {
  useAdmissions,
  useDeleteAdmission,
  useReviewAdmission,
  useApproveAdmission,
  useRejectAdmission,
  useCancelAdmission,
} from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type {
  Admission,
  AdmissionListParams,
  AdmissionStatus,
} from '@/types/api';
import type { BadgeProps } from '@/components/ui/badge';

function statusBadgeVariant(status: AdmissionStatus): BadgeProps['variant'] {
  switch (status) {
    case 'submitted':
      return 'secondary';
    case 'under_review':
      return 'warning';
    case 'approved':
      return 'success';
    case 'rejected':
      return 'destructive';
    case 'enrolled':
      return 'success';
    case 'cancelled':
      return 'secondary';
    default:
      return 'secondary';
  }
}

export function AdmissionsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('application_number');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Admission | null>(null);
  const [toDelete, setToDelete] = useState<Admission | null>(null);
  const [toEnroll, setToEnroll] = useState<Admission | null>(null);

  const enums = useAcademicsEnums();

  const params = useMemo<AdmissionListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as AdmissionStatus),
    }),
    [page, sort, search, statusFilter],
  );

  const { data, isLoading, isFetching } = useAdmissions(params);
  const deleteMut = useDeleteAdmission();
  const reviewMut = useReviewAdmission();
  const approveMut = useApproveAdmission();
  const rejectMut = useRejectAdmission();
  const cancelMut = useCancelAdmission();

  const canCreate = has(PERMISSIONS.admissionCreate);
  const canUpdate = has(PERMISSIONS.admissionUpdate);
  const canDelete = has(PERMISSIONS.admissionDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (a: Admission) => {
    setEditing(a);
    setFormOpen(true);
  };

  const runTransition = (
    mut:
      | typeof reviewMut
      | typeof approveMut
      | typeof rejectMut
      | typeof cancelMut,
    a: Admission,
    successMessage: string,
  ) => {
    mut.mutate(
      { id: a.id, body: {} },
      {
        onSuccess: () => toast.success(successMessage),
        onError: (err) =>
          toast.error('Action failed', { description: getErrorMessage(err) }),
      },
    );
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Application deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Admission>[] = [
    {
      id: 'application',
      header: 'Application',
      sortKey: 'application_number',
      cell: (a) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {a.application_number}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {a.applicant_name}
          </p>
        </div>
      ),
    },
    {
      id: 'program',
      header: 'Program',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.program?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (a) => (
        <Badge variant={statusBadgeVariant(a.status)}>
          {humanizeEnum(a.status)}
        </Badge>
      ),
    },
    {
      id: 'applied',
      header: 'Applied',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.applied_date ?? '—'}
        </span>
      ),
    },
    {
      id: 'student',
      header: 'Student',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.student ? a.student.full_name : '—'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (a) => {
        const canEdit =
          canUpdate &&
          !['enrolled', 'cancelled', 'rejected'].includes(a.status);
        const canReview = canUpdate && a.status === 'submitted';
        const canApprove =
          canUpdate && ['submitted', 'under_review'].includes(a.status);
        const canReject =
          canUpdate && ['submitted', 'under_review'].includes(a.status);
        const canEnroll = canUpdate && a.status === 'approved';
        const canCancel =
          canUpdate &&
          ['submitted', 'under_review', 'approved'].includes(a.status);
        const hasTransitions =
          canReview || canApprove || canReject || canEnroll || canCancel;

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
                {canEdit && (
                  <DropdownMenuItem onSelect={() => openEdit(a)}>
                    <Pencil />
                    Edit
                  </DropdownMenuItem>
                )}
                {hasTransitions && (canEdit ? <DropdownMenuSeparator /> : null)}
                {canReview && (
                  <DropdownMenuItem
                    onSelect={() =>
                      runTransition(reviewMut, a, 'Application under review')
                    }
                  >
                    <Eye />
                    Mark under review
                  </DropdownMenuItem>
                )}
                {canApprove && (
                  <DropdownMenuItem
                    onSelect={() =>
                      runTransition(approveMut, a, 'Application approved')
                    }
                  >
                    <Check />
                    Approve
                  </DropdownMenuItem>
                )}
                {canReject && (
                  <DropdownMenuItem
                    onSelect={() =>
                      runTransition(rejectMut, a, 'Application rejected')
                    }
                  >
                    <X />
                    Reject
                  </DropdownMenuItem>
                )}
                {canEnroll && (
                  <DropdownMenuItem onSelect={() => setToEnroll(a)}>
                    <GraduationCap />
                    Enroll student
                  </DropdownMenuItem>
                )}
                {canCancel && (
                  <DropdownMenuItem
                    onSelect={() =>
                      runTransition(cancelMut, a, 'Application cancelled')
                    }
                  >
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
        title="Admissions"
        description="Track applications from submission through enrollment."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New application
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search applications…"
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
          <SelectTrigger className="sm:w-48">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {(enums.data?.admission_statuses ?? []).map((s) => (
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
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={ClipboardList}
            title={
              search || statusFilter !== 'all'
                ? 'No matching applications'
                : 'No applications yet'
            }
            description={
              search || statusFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Create your first application to start the admissions pipeline.'
            }
            action={
              canCreate && !search && statusFilter === 'all' ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New application
                </Button>
              ) : undefined
            }
          />
        }
      />

      <AdmissionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        admission={editing}
      />
      <EnrollAdmissionDialog
        admission={toEnroll}
        open={!!toEnroll}
        onOpenChange={(o) => !o && setToEnroll(null)}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete application?"
        description={
          <>
            This will remove application{' '}
            <span className="font-medium text-foreground">
              {toDelete?.application_number}
            </span>
            . This action cannot be undone.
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
