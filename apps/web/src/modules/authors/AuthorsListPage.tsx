import { useMemo, useState } from 'react';
import {
  PenLine,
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
import { AuthorFormDialog } from './AuthorFormDialog';
import { useAuthors, useDeleteAuthor } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { Author, AuthorListParams } from '@/types/api';

export function AuthorsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Author | null>(null);
  const [toDelete, setToDelete] = useState<Author | null>(null);

  const params = useMemo<AuthorListParams>(
    () => ({ page, page_size: 10, sort, search: search || undefined }),
    [page, sort, search],
  );

  const { data, isLoading, isFetching } = useAuthors(params);
  const deleteMut = useDeleteAuthor();

  const canCreate = has(PERMISSIONS.authorCreate);
  const canUpdate = has(PERMISSIONS.authorUpdate);
  const canDelete = has(PERMISSIONS.authorDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (a: Author) => {
    setEditing(a);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Author deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Author>[] = [
    {
      id: 'name',
      header: 'Author',
      sortKey: 'name',
      cell: (a) => (
        <span className="font-medium text-foreground">{a.name}</span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (a) => (
        <Badge variant={a.is_active ? 'success' : 'secondary'}>
          {a.is_active ? 'Active' : 'Inactive'}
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
              {canUpdate && (
                <DropdownMenuItem onSelect={() => openEdit(a)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => setToDelete(a)}>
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
        title="Authors"
        description="Maintain the authors credited on library books."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New author
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
        <Input
          placeholder="Search authors…"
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
        rowKey={(a) => a.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={PenLine}
            title={search ? 'No matching authors' : 'No authors yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Add your first author to credit on books.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New author
                </Button>
              ) : undefined
            }
          />
        }
      />

      <AuthorFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        author={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete author?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Authors linked to books cannot be deleted.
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
