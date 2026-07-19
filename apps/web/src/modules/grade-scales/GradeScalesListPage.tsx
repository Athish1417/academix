import { useMemo, useState } from 'react';
import {
  Award,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toaster';
import { GradeScaleFormDialog } from './GradeScaleFormDialog';
import { useGradeScales, useDeleteGradeScale } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { GradeScale, GradeScaleListParams } from '@/types/api';

export function GradeScalesListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GradeScale | null>(null);
  const [toDelete, setToDelete] = useState<GradeScale | null>(null);

  const params = useMemo<GradeScaleListParams>(
    () => ({ page, page_size: 10, sort: 'name', search: search || undefined }),
    [page, search],
  );

  const { data, isLoading, isFetching } = useGradeScales(params);
  const deleteMut = useDeleteGradeScale();

  const canCreate = has(PERMISSIONS.examCreate);
  const canUpdate = has(PERMISSIONS.examUpdate);
  const canDelete = has(PERMISSIONS.examDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (g: GradeScale) => {
    setEditing(g);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Grade scale deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<GradeScale>[] = [
    {
      id: 'name',
      header: 'Grade scale',
      sortKey: 'name',
      cell: (g) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{g.name}</p>
          <p className="truncate text-xs text-muted-foreground">{g.code}</p>
        </div>
      ),
    },
    {
      id: 'default',
      header: 'Default',
      cell: (g) => (
        <Badge variant={g.is_default ? 'success' : 'secondary'}>
          {g.is_default ? 'Default' : '—'}
        </Badge>
      ),
    },
    {
      id: 'bands',
      header: 'Bands',
      cell: (g) => (
        <span className="text-sm text-muted-foreground">
          {`${g.bands.length} bands`}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (g) => (
        <Badge variant={g.is_active ? 'success' : 'secondary'}>
          {g.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (g) => (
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
                <DropdownMenuItem onSelect={() => openEdit(g)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(g)}>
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
        title="Grade Scales"
        description="Percentage-to-grade mappings used to grade exams."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New grade scale
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
        <Input
          placeholder="Search grade scales…"
          leftIcon={<Search />}
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            setPage(1);
          }}
        />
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
        rowKey={(g) => g.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Award}
            title={search ? 'No matching grade scales' : 'No grade scales yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first grade scale to grade exams.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New grade scale
                </Button>
              ) : undefined
            }
          />
        }
      />

      <GradeScaleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        gradeScale={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete grade scale?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Grade scales used by exams cannot be deleted.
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
