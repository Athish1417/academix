import { useMemo, useState } from 'react';
import {
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Tags,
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
import { humanizeEnum } from '@/modules/academics/form-kit';
import { FeeCategoryFormDialog } from './FeeCategoryFormDialog';
import { useFeeCategories, useDeleteFeeCategory } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { FeeCategory, FeeCategoryListParams } from '@/types/api';

export function FeeCategoriesListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FeeCategory | null>(null);
  const [toDelete, setToDelete] = useState<FeeCategory | null>(null);

  const params = useMemo<FeeCategoryListParams>(
    () => ({ page, page_size: 10, sort, search: search || undefined }),
    [page, sort, search],
  );

  const { data, isLoading, isFetching } = useFeeCategories(params);
  const deleteMut = useDeleteFeeCategory();

  const canCreate = has(PERMISSIONS.feeCategoryCreate);
  const canUpdate = has(PERMISSIONS.feeCategoryUpdate);
  const canDelete = has(PERMISSIONS.feeCategoryDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (c: FeeCategory) => {
    setEditing(c);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Fee category deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<FeeCategory>[] = [
    {
      id: 'name',
      header: 'Category',
      sortKey: 'name',
      cell: (c) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{c.name}</p>
          <p className="truncate text-xs text-muted-foreground">{c.code}</p>
        </div>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      cell: (c) => <Badge variant="outline">{humanizeEnum(c.category_type)}</Badge>,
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
        title="Fee Categories"
        description="Classify fees into categories used to build fee structures."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New category
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
        <Input
          placeholder="Search categories…"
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
        rowKey={(c) => c.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Tags}
            title={search ? 'No matching categories' : 'No fee categories yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first fee category to organize fees.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New category
                </Button>
              ) : undefined
            }
          />
        }
      />

      <FeeCategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        feeCategory={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete fee category?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Categories used by fee structures cannot be deleted.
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
