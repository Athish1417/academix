import { useMemo, useState } from 'react';
import {
  Eye,
  GraduationCap,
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
import { StudentFormDialog } from './StudentFormDialog';
import { StudentDetailDrawer } from './StudentDetailDrawer';
import { useStudents, useDeleteStudent } from './hooks';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useAcademicsEnums, useProgramOptions } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Student, StudentListParams } from '@/types/api';

export function StudentsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('first_name');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [programFilter, setProgramFilter] = useState<string>('all');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Student | null>(null);

  const enums = useAcademicsEnums();
  const programs = useProgramOptions();

  const params = useMemo<StudentListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      enrollment_status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as StudentListParams['enrollment_status']),
      program_id: programFilter === 'all' ? undefined : programFilter,
    }),
    [page, sort, search, statusFilter, programFilter],
  );

  const { data, isLoading, isFetching } = useStudents(params);
  const deleteMut = useDeleteStudent();

  const canCreate = has(PERMISSIONS.studentCreate);
  const canUpdate = has(PERMISSIONS.studentUpdate);
  const canDelete = has(PERMISSIONS.studentDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (s: Student) => {
    setEditing(s);
    setFormOpen(true);
  };
  const openDetail = (s: Student) => {
    setDetailStudent(s);
    setDetailOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Student deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Student>[] = [
    {
      id: 'student',
      header: 'Student',
      sortKey: 'first_name',
      cell: (s) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{s.full_name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {s.admission_number}
          </p>
        </div>
      ),
    },
    {
      id: 'program',
      header: 'Program',
      cell: (s) => (
        <span className="text-sm text-muted-foreground">
          {s.program?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'enrollment',
      header: 'Enrollment',
      cell: (s) => (
        <Badge
          variant={s.enrollment_status === 'enrolled' ? 'success' : 'secondary'}
        >
          {humanizeEnum(s.enrollment_status)}
        </Badge>
      ),
    },
    {
      id: 'parents',
      header: 'Guardians',
      cell: (s) => <Badge variant="secondary">{s.parents.length}</Badge>,
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (s) => (
        <div onClick={(e) => e.stopPropagation()} className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => openDetail(s)}>
                <Eye />
                View details
              </DropdownMenuItem>
              {canUpdate && (
                <DropdownMenuItem onSelect={() => openEdit(s)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(s)}>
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

  const statusOptions = enums.data?.enrollment_statuses ?? [];
  const programOptions = programs.data ?? [];
  const hasFilters =
    !!search || statusFilter !== 'all' || programFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        description="Manage enrolled students, their programs and guardians."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New student
            </Button>
          )
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search students…"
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
            <SelectValue placeholder="Enrollment" />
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
        <Select
          value={programFilter}
          onValueChange={(v) => {
            setProgramFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder="Program" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All programs</SelectItem>
            {programOptions.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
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
        rowKey={(s) => s.id}
        onRowClick={openDetail}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={GraduationCap}
            title={hasFilters ? 'No matching students' : 'No students yet'}
            description={
              hasFilters
                ? 'Try adjusting your search or filters.'
                : 'Add your first student to start managing enrollments.'
            }
            action={
              canCreate && !hasFilters ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New student
                </Button>
              ) : undefined
            }
          />
        }
      />

      <StudentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        student={editing}
      />
      <StudentDetailDrawer
        studentId={detailStudent?.id ?? null}
        fallback={detailStudent}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete student?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.full_name}
            </span>
            . Students linked to enrollments or guardians cannot be deleted.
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
