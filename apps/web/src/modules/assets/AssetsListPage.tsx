import { useMemo, useState } from 'react';
import {
  Package,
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
import { Badge, type BadgeProps } from '@/components/ui/badge';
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
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useInventoryEnums } from '@/modules/academics/lookups';
import { AssetFormDialog } from './AssetFormDialog';
import { useAssets, useDeleteAsset } from './hooks';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import { formatCurrency } from '@/utils/format';
import type { Asset, AssetListParams, AssetStatus } from '@/types/api';

function statusBadgeVariant(status: AssetStatus): BadgeProps['variant'] {
  switch (status) {
    case 'available':
      return 'success';
    case 'issued':
      return 'info';
    case 'maintenance':
      return 'warning';
    case 'damaged':
      return 'destructive';
    default:
      return 'secondary';
  }
}

export function AssetsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('name');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Asset | null>(null);
  const [toDelete, setToDelete] = useState<Asset | null>(null);

  const enums = useInventoryEnums();

  const params = useMemo<AssetListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      status:
        statusFilter === 'all' ? undefined : (statusFilter as AssetStatus),
    }),
    [page, sort, search, statusFilter],
  );

  const { data, isLoading, isFetching } = useAssets(params);
  const deleteMut = useDeleteAsset();

  const canCreate = has(PERMISSIONS.assetCreate);
  const canUpdate = has(PERMISSIONS.assetUpdate);
  const canDelete = has(PERMISSIONS.assetDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (a: Asset) => {
    setEditing(a);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Asset deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<Asset>[] = [
    {
      id: 'name',
      header: 'Asset',
      sortKey: 'name',
      cell: (a) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{a.name}</p>
          <p className="truncate text-xs text-muted-foreground">{a.asset_tag}</p>
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.asset_category?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (a) => (
        <Badge variant={statusBadgeVariant(a.status)}>
          {humanizeEnum(a.status)}
        </Badge>
      ),
    },
    {
      id: 'cost',
      header: 'Cost',
      align: 'right',
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {a.cost != null ? formatCurrency(a.cost) : '—'}
        </span>
      ),
    },
    {
      id: 'quantity',
      header: 'Qty',
      align: 'right',
      cell: (a) => <span className="text-sm">{a.quantity}</span>,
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
        title="Assets"
        description="Track physical assets, their category, vendor and status."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New asset
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search assets…"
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
          <SelectTrigger className="sm:w-48">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {(enums.data?.asset_statuses ?? []).map((s) => (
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
        rowKey={(a) => a.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Package}
            title={
              search || statusFilter !== 'all'
                ? 'No matching assets'
                : 'No assets yet'
            }
            description={
              search || statusFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Add your first asset to start tracking inventory.'
            }
            action={
              canCreate && !search && statusFilter === 'all' ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New asset
                </Button>
              ) : undefined
            }
          />
        }
      />

      <AssetFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        asset={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete asset?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            . Assets with allocations or maintenance records cannot be deleted.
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
