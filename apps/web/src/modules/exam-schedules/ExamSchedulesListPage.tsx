import { useMemo, useState } from 'react';
import {
  CalendarClock,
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
import { ExamScheduleFormDialog } from './ExamScheduleFormDialog';
import { useExamSchedules, useDeleteExamSchedule } from './hooks';
import { useExamOptions } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { ExamSchedule, ExamScheduleListParams } from '@/types/api';

export function ExamSchedulesListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('exam_date');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [examFilter, setExamFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ExamSchedule | null>(null);
  const [toDelete, setToDelete] = useState<ExamSchedule | null>(null);

  const exams = useExamOptions();

  const params = useMemo<ExamScheduleListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      exam_id: examFilter === 'all' ? undefined : examFilter,
    }),
    [page, sort, search, examFilter],
  );

  const { data, isLoading, isFetching } = useExamSchedules(params);
  const deleteMut = useDeleteExamSchedule();

  const canCreate = has(PERMISSIONS.examCreate);
  const canUpdate = has(PERMISSIONS.examUpdate);
  const canDelete = has(PERMISSIONS.examDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (sch: ExamSchedule) => {
    setEditing(sch);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Exam schedule deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<ExamSchedule>[] = [
    {
      id: 'exam',
      header: 'Exam',
      cell: (sch) => (
        <span className="font-medium text-foreground">
          {sch.exam?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'section',
      header: 'Section',
      cell: (sch) => (
        <span className="text-sm text-muted-foreground">
          {sch.section?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'subject',
      header: 'Subject',
      cell: (sch) => (
        <span className="text-sm text-muted-foreground">
          {sch.subject?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'date',
      header: 'Date',
      cell: (sch) => (
        <span className="text-sm text-muted-foreground">
          {sch.exam_date ?? '—'}
        </span>
      ),
    },
    {
      id: 'marks',
      header: 'Marks',
      cell: (sch) => (
        <span className="text-sm text-muted-foreground">
          {`${sch.max_marks} / pass ${sch.pass_marks}`}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (sch) => (
        <Badge variant={sch.is_active ? 'success' : 'secondary'}>
          {sch.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (sch) => (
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
                <DropdownMenuItem onSelect={() => openEdit(sch)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    destructive
                    onSelect={() => setToDelete(sch)}
                  >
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
        title="Exam Schedules"
        description="Per-subject sittings for each exam and section."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New schedule
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search schedules…"
            leftIcon={<Search />}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={examFilter}
          onValueChange={(v) => {
            setExamFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="All exams" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All exams</SelectItem>
            {(exams.data ?? []).map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.name}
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
        rowKey={(sch) => sch.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={CalendarClock}
            title={search ? 'No matching schedules' : 'No exam schedules yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first exam schedule to plan sittings.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New schedule
                </Button>
              ) : undefined
            }
          />
        }
      />

      <ExamScheduleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        schedule={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete exam schedule?"
        description={
          <>
            This will remove the schedule for{' '}
            <span className="font-medium text-foreground">
              {toDelete?.subject?.name ?? 'this subject'}
            </span>
            . Schedules with recorded marks cannot be deleted.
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
