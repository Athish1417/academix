import { useMemo, useState } from 'react';
import {
  FileText,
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
import { ExamFormDialog } from './ExamFormDialog';
import { useExams, useDeleteExam } from './hooks';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useOperationsEnums } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Exam, ExamListParams } from '@/types/api';

export function ExamsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [toDelete, setToDelete] = useState<Exam | null>(null);

  const enums = useOperationsEnums();

  const params = useMemo<ExamListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as ExamListParams['status']),
    }),
    [page, sort, search, statusFilter],
  );

  const { data, isLoading, isFetching } = useExams(params);
  const deleteMut = useDeleteExam();

  const canCreate = has(PERMISSIONS.examCreate);
  const canUpdate = has(PERMISSIONS.examUpdate);
  const canDelete = has(PERMISSIONS.examDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (e: Exam) => {
    setEditing(e);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Exam deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Exam>[] = [
    {
      id: 'name',
      header: 'Exam',
      sortKey: 'name',
      cell: (e) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{e.name}</p>
          <p className="truncate text-xs text-muted-foreground">{e.code}</p>
        </div>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      cell: (e) => (
        <span className="text-sm text-muted-foreground">
          {e.exam_type?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'program',
      header: 'Program',
      cell: (e) => (
        <span className="text-sm text-muted-foreground">
          {e.program?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'exam_status',
      header: 'Stage',
      cell: (e) => <Badge variant="outline">{humanizeEnum(e.status)}</Badge>,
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

  const statusOptions = enums.data?.exam_statuses ?? [];
  const hasFilters = !!search || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exams"
        description="Examination events, their schedules and grading."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New exam
            </Button>
          )
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search exams…"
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
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {statusOptions.map((s) => (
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
        rowKey={(e) => e.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={FileText}
            title={hasFilters ? 'No matching exams' : 'No exams yet'}
            description={
              hasFilters
                ? 'Try adjusting your search or filters.'
                : 'Create your first exam to schedule assessments.'
            }
            action={
              canCreate && !hasFilters ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New exam
                </Button>
              ) : undefined
            }
          />
        }
      />

      <ExamFormDialog open={formOpen} onOpenChange={setFormOpen} exam={editing} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete exam?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Exams with schedules or marks cannot be deleted.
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
