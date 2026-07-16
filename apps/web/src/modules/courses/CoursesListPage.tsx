import { useMemo, useState } from 'react';
import {
  BookOpen,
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
import { CourseFormDialog } from './CourseFormDialog';
import { useCourses, useDeleteCourse } from './hooks';
import { useProgramOptions } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Course, CourseListParams } from '@/types/api';

export function CoursesListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [programFilter, setProgramFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [toDelete, setToDelete] = useState<Course | null>(null);

  const programs = useProgramOptions();

  const params = useMemo<CourseListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      program_id: programFilter === 'all' ? undefined : programFilter,
    }),
    [page, sort, search, programFilter],
  );

  const { data, isLoading, isFetching } = useCourses(params);
  const deleteMut = useDeleteCourse();

  const canCreate = has(PERMISSIONS.courseCreate);
  const canUpdate = has(PERMISSIONS.courseUpdate);
  const canDelete = has(PERMISSIONS.courseDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (c: Course) => {
    setEditing(c);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Course deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Course>[] = [
    {
      id: 'name',
      header: 'Course',
      sortKey: 'name',
      cell: (c) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{c.name}</p>
          <p className="truncate text-xs text-muted-foreground">{c.code}</p>
        </div>
      ),
    },
    {
      id: 'program',
      header: 'Program',
      cell: (c) => (
        <span className="text-sm text-muted-foreground">
          {c.program?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'subject',
      header: 'Subject',
      cell: (c) => (
        <span className="text-sm text-muted-foreground">
          {c.subject?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'teachers',
      header: 'Teachers',
      cell: (c) =>
        c.teachers.length === 0 ? (
          <span className="text-sm text-muted-foreground">—</span>
        ) : c.teachers.length === 1 ? (
          <span className="text-sm text-muted-foreground">
            {c.teachers[0].full_name}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">
            {c.teachers[0].full_name}
            <Badge variant="secondary" className="ml-2">
              +{c.teachers.length - 1}
            </Badge>
          </span>
        ),
    },
    {
      id: 'credits',
      header: 'Credits',
      cell: (c) => (
        <span className="text-sm text-muted-foreground">
          {c.credits ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (c) => (
        <Badge variant={c.is_active ? 'success' : 'secondary'}>
          {c.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (c) => (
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
                <DropdownMenuItem onSelect={() => openEdit(c)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(c)}>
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
        title="Courses"
        description="Offer subjects within programs and assign teachers."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New course
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search courses…"
            leftIcon={<Search />}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={programFilter}
          onValueChange={(v) => {
            setProgramFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="All programs" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All programs</SelectItem>
            {(programs.data ?? []).map((p) => (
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
        rowKey={(c) => c.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={BookOpen}
            title={search ? 'No matching courses' : 'No courses yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first course to offer subjects within programs.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New course
                </Button>
              ) : undefined
            }
          />
        }
      />

      <CourseFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        course={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete course?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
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
