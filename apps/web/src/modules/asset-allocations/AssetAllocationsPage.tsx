import { useMemo, useState } from 'react';
import {
  ClipboardList,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { DataTable, type Column } from '@/components/DataTable';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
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
import { AllocateAssetDialog } from './AllocateAssetDialog';
import {
  useAssetAllocations,
  useReturnAsset,
  useDeleteAssetAllocation,
} from './hooks';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type {
  AssetAllocation,
  AssetAllocationListParams,
  AssetAllocationStatus,
} from '@/types/api';

function statusBadgeVariant(
  status: AssetAllocationStatus,
): BadgeProps['variant'] {
  return status === 'issued' ? 'info' : 'success';
}

export function AssetAllocationsPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [allocateOpen, setAllocateOpen] = useState(false);
  const [toDelete, setToDelete] = useState<AssetAllocation | null>(null);

  const enums = useInventoryEnums();

  const params = useMemo<AssetAllocationListParams>(
    () => ({
      page,
      page_size: 10,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as AssetAllocationStatus),
    }),
    [page, statusFilter],
  );

  const { data, isLoading, isFetching } = useAssetAllocations(params);
  const returnMut = useReturnAsset();
  const deleteMut = useDeleteAssetAllocation();

  const canCreate = has(PERMISSIONS.assetAllocationCreate);
  const canUpdate = has(PERMISSIONS.assetAllocationUpdate);
  const canDelete = has(PERMISSIONS.assetAllocationDelete);

  const handleReturn = (al: AssetAllocation) => {
    returnMut.mutate(
      { id: al.id, body: {} },
      {
        onSuccess: () => toast.success('Asset returned'),
        onError: (err) =>
          toast.error('Could not return asset', {
            description: getErrorMessage(err),
          }),
      },
    );
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Allocation deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<AssetAllocation>[] = [
    {
      id: 'asset',
      header: 'Asset',
      cell: (al) => (
        <span className="font-medium text-foreground">
          {al.asset?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'allocated_to',
      header: 'Allocated to',
      cell: (al) => (
        <span className="text-sm text-muted-foreground">
          {al.allocated_to_name ?? '—'}
        </span>
      ),
    },
    {
      id: 'allocated_date',
      header: 'Allocated date',
      cell: (al) => (
        <span className="text-sm text-muted-foreground">
          {al.allocated_date ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (al) => (
        <Badge variant={statusBadgeVariant(al.status)}>
          {humanizeEnum(al.status)}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (al) => {
        const canReturn = canUpdate && al.status === 'issued';
        if (!canReturn && !canDelete) return null;
        return (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex justify-end"
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                {canReturn && (
                  <DropdownMenuItem onSelect={() => handleReturn(al)}>
                    <RotateCcw />
                    Return
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <>
                    {canReturn && <DropdownMenuSeparator />}
                    <DropdownMenuItem
                      destructive
                      onSelect={() => setToDelete(al)}
                    >
                      <Trash2 />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asset Allocations"
        description="Allocate assets to teachers, rooms and users, and track returns."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={() => setAllocateOpen(true)}>
              <Plus className="size-4" />
              Allocate asset
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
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
            {(enums.data?.asset_allocation_statuses ?? []).map((s) => (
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
        onPageChange={setPage}
        rowKey={(al) => al.id}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={ClipboardList}
            title={
              statusFilter !== 'all'
                ? 'No matching allocations'
                : 'No allocations yet'
            }
            description={
              statusFilter !== 'all'
                ? 'Try adjusting your filter.'
                : 'Allocate an asset to start tracking its assignment.'
            }
            action={
              canCreate && statusFilter === 'all' ? (
                <Button variant="gradient" onClick={() => setAllocateOpen(true)}>
                  <Plus className="size-4" />
                  Allocate asset
                </Button>
              ) : undefined
            }
          />
        }
      />

      <AllocateAssetDialog open={allocateOpen} onOpenChange={setAllocateOpen} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete allocation?"
        description={
          <>
            This will remove the allocation record for{' '}
            <span className="font-medium text-foreground">
              {toDelete?.asset?.name ?? 'this asset'}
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
