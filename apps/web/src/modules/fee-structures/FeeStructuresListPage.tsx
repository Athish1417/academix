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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toaster';
import { FeeStructureFormDialog } from './FeeStructureFormDialog';
import { useFeeStructures, useDeleteFeeStructure } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import { formatCurrency } from '@/utils/format';
import type { FeeStructure, FeeStructureListParams } from '@/types/api';

export function FeeStructuresListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FeeStructure | null>(null);
  const [toDelete, setToDelete] = useState<FeeStructure | null>(null);

  const params = useMemo<FeeStructureListParams>(
    () => ({ page, page_size: 10, sort, search: search || undefined }),
    [page, sort, search],
  );

  const { data, isLoading, isFetching } = useFeeStructures(params);
  const deleteMut = useDeleteFeeStructure();

  const canCreate = has(PERMISSIONS.feeStructureCreate);
  const canUpdate = has(PERMISSIONS.feeStructureUpdate);
  const canDelete = has(PERMISSIONS.feeStructureDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (s: FeeStructure) => {
    setEditing(s);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Fee structure deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<FeeStructure>[] = [
    {
      id: 'name',
      header: 'Structure',
      sortKey: 'name',
      cell: (s) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{s.name}</p>
          <p className="truncate text-xs text-muted-foreground">{s.code}</p>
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
      id: 'items',
      header: 'Items',
      cell: (s) => (
        <span className="text-sm text-muted-foreground">
          {`${s.items.length} items`}
        </span>
      ),
    },
    {
      id: 'total',
      header: 'Total',
      cell: (s) => (
        <span className="text-sm font-medium text-foreground">
          {formatCurrency(s.total)}
        </span>
      ),
    },
    {
      id: 'fine',
      header: 'Fine/day',
      cell: (s) => (
        <span className="text-sm text-muted-foreground">
          {formatCurrency(s.fine_per_day)}
        </span>
      ),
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Structures"
        description="Bundle fee categories into structures billed to students."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New structure
            </Button>
          )
        }
      />

      <div className="sm:max-w-xs">
        <Input
          placeholder="Search structures…"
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
        rowKey={(s) => s.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={FileText}
            title={search ? 'No matching structures' : 'No fee structures yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Create your first fee structure to start billing students.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New structure
                </Button>
              ) : undefined
            }
          />
        }
      />

      <FeeStructureFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        feeStructure={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete fee structure?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Structures assigned to students cannot be deleted.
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
