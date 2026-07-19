import { useMemo, useState } from 'react';
import {
  BookCopy as BookCopyIcon,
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
import { BookCopyFormDialog } from './BookCopyFormDialog';
import { useBookCopies, useDeleteBookCopy } from './hooks';
import { useLibraryEnums } from '@/modules/academics/lookups';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type {
  BookCopy,
  BookCopyListParams,
  BookCopyStatus,
} from '@/types/api';

export function BookCopiesListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('accession_number');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BookCopy | null>(null);
  const [toDelete, setToDelete] = useState<BookCopy | null>(null);

  const enums = useLibraryEnums();

  const params = useMemo<BookCopyListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as BookCopyStatus),
    }),
    [page, sort, search, statusFilter],
  );

  const { data, isLoading, isFetching } = useBookCopies(params);
  const deleteMut = useDeleteBookCopy();

  const canCreate = has(PERMISSIONS.bookCreate);
  const canUpdate = has(PERMISSIONS.bookUpdate);
  const canDelete = has(PERMISSIONS.bookDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (c: BookCopy) => {
    setEditing(c);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Book copy deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<BookCopy>[] = [
    {
      id: 'accession_number',
      header: 'Accession',
      sortKey: 'accession_number',
      cell: (c) => (
        <span className="font-medium text-foreground">
          {c.accession_number}
        </span>
      ),
    },
    {
      id: 'book',
      header: 'Book',
      cell: (c) => (
        <span className="text-sm text-muted-foreground">
          {c.book?.title ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (c) => <Badge variant="secondary">{humanizeEnum(c.status)}</Badge>,
    },
    {
      id: 'shelf',
      header: 'Shelf',
      cell: (c) => (
        <span className="text-sm text-muted-foreground">{c.shelf ?? '—'}</span>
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
        title="Book Copies"
        description="Track individual physical copies and their availability."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New copy
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search by accession…"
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
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {(enums.data?.book_copy_statuses ?? []).map((s) => (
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
        rowKey={(c) => c.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={BookCopyIcon}
            title={search ? 'No matching copies' : 'No book copies yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Add your first copy to track availability.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New copy
                </Button>
              ) : undefined
            }
          />
        }
      />

      <BookCopyFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        copy={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete book copy?"
        description={
          <>
            This will remove copy{' '}
            <span className="font-medium text-foreground">
              {toDelete?.accession_number}
            </span>
            . Copies with circulation history cannot be deleted.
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
