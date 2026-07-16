import { useMemo, useState } from 'react';
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserSquare2,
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
import { TeacherFormDialog } from './TeacherFormDialog';
import { TeacherDetailDrawer } from './TeacherDetailDrawer';
import { useTeachers, useDeleteTeacher } from './hooks';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useAcademicsEnums } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Teacher, TeacherListParams } from '@/types/api';

export function TeachersListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('first_name');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [detailTeacher, setDetailTeacher] = useState<Teacher | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Teacher | null>(null);

  const enums = useAcademicsEnums();

  const params = useMemo<TeacherListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as TeacherListParams['status']),
    }),
    [page, sort, search, statusFilter],
  );

  const { data, isLoading, isFetching } = useTeachers(params);
  const deleteMut = useDeleteTeacher();

  const canCreate = has(PERMISSIONS.teacherCreate);
  const canUpdate = has(PERMISSIONS.teacherUpdate);
  const canDelete = has(PERMISSIONS.teacherDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (t: Teacher) => {
    setEditing(t);
    setFormOpen(true);
  };
  const openDetail = (t: Teacher) => {
    setDetailTeacher(t);
    setDetailOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Teacher deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Teacher>[] = [
    {
      id: 'teacher',
      header: 'Teacher',
      sortKey: 'first_name',
      cell: (t) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{t.full_name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {t.employee_code}
          </p>
        </div>
      ),
    },
    {
      id: 'email',
      header: 'Email',
      cell: (t) => (
        <span className="text-sm text-muted-foreground">{t.email ?? '—'}</span>
      ),
    },
    {
      id: 'department',
      header: 'Department',
      cell: (t) => (
        <span className="text-sm text-muted-foreground">
          {t.department?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (t) => (
        <Badge variant={t.status === 'active' ? 'success' : 'secondary'}>
          {humanizeEnum(t.status)}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (t) => (
        <div onClick={(e) => e.stopPropagation()} className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => openDetail(t)}>
                <Eye />
                View details
              </DropdownMenuItem>
              {canUpdate && (
                <DropdownMenuItem onSelect={() => openEdit(t)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(t)}>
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

  const statusOptions = enums.data?.teacher_statuses ?? [];
  const hasFilters = !!search || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers"
        description="Manage teaching staff, their departments and status."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New teacher
            </Button>
          )
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search teachers…"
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
        rowKey={(t) => t.id}
        onRowClick={openDetail}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={UserSquare2}
            title={hasFilters ? 'No matching teachers' : 'No teachers yet'}
            description={
              hasFilters
                ? 'Try adjusting your search or filters.'
                : 'Add your first teacher to build your teaching staff.'
            }
            action={
              canCreate && !hasFilters ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New teacher
                </Button>
              ) : undefined
            }
          />
        }
      />

      <TeacherFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        teacher={editing}
      />
      <TeacherDetailDrawer
        teacherId={detailTeacher?.id ?? null}
        fallback={detailTeacher}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete teacher?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.full_name}
            </span>
            . Teachers linked to departments or courses cannot be deleted.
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
