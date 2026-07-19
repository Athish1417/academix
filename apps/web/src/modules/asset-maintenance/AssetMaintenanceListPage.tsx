import { useMemo, useState } from 'react';
import {
  Wrench,
  CheckCircle2,
  MoreHorizontal,
  Pencil,
  Plus,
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
import { AssetMaintenanceFormDialog } from './AssetMaintenanceFormDialog';
import {
  useAssetMaintenanceList,
  useCompleteAssetMaintenance,
  useDeleteAssetMaintenance,
} from './hooks';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import { formatCurrency } from '@/utils/format';
import type {
  AssetMaintenance,
  AssetMaintenanceListParams,
  MaintenanceStatus,
} from '@/types/api';

function statusBadgeVariant(status: MaintenanceStatus): BadgeProps['variant'] {
  switch (status) {
    case 'completed':
      return 'success';
    case 'in_progress':
      return 'info';
    default:
      return 'warning';
  }
}

export function AssetMaintenanceListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssetMaintenance | null>(null);
  const [toDelete, setToDelete] = useState<AssetMaintenance | null>(null);

  const enums = useInventoryEnums();

  const params = useMemo<AssetMaintenanceListParams>(
    () => ({
      page,
      page_size: 10,
      status:
        statusFilter === 'all'
          ? undefined
          : (statusFilter as MaintenanceStatus),
    }),
    [page, statusFilter],
  );

  const { data, isLoading, isFetching } = useAssetMaintenanceList(params);
  const completeMut = useCompleteAssetMaintenance();
  const deleteMut = useDeleteAssetMaintenance();

  const canCreate = has(PERMISSIONS.assetMaintenanceCreate);
  const canUpdate = has(PERMISSIONS.assetMaintenanceUpdate);
  const canDelete = has(PERMISSIONS.assetMaintenanceDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (m: AssetMaintenance) => {
    setEditing(m);
    setFormOpen(true);
  };

  const handleComplete = (m: AssetMaintenance) => {
    completeMut.mutate(m.id, {
      onSuccess: () => toast.success('Maintenance completed'),
      onError: (err) =>
        toast.error('Could not complete maintenance', {
          description: getErrorMessage(err),
        }),
    });
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Maintenance deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<AssetMaintenance>[] = [
    {
      id: 'asset',
      header: 'Asset',
      cell: (m) => (
        <span className="font-medium text-foreground">
          {m.asset?.name ?? '—'}
        </span>
      ),
    },
    {
      id: 'maintenance_date',
      header: 'Date',
      cell: (m) => (
        <span className="text-sm text-muted-foreground">
          {m.maintenance_date ?? '—'}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (m) => (
        <Badge variant={statusBadgeVariant(m.status)}>
          {humanizeEnum(m.status)}
        </Badge>
      ),
    },
    {
      id: 'cost',
      header: 'Cost',
      align: 'right',
      cell: (m) => (
        <span className="text-sm text-muted-foreground">
          {m.cost != null ? formatCurrency(m.cost) : '—'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'right',
      cell: (m) => {
        const canComplete = canUpdate && m.status !== 'completed';
        if (!canUpdate && !canDelete) return null;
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
                {canUpdate && (
                  <DropdownMenuItem onSelect={() => openEdit(m)}>
                    <Pencil />
                    Edit
                  </DropdownMenuItem>
                )}
                {canComplete && (
                  <DropdownMenuItem onSelect={() => handleComplete(m)}>
                    <CheckCircle2 />
                    Complete
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      destructive
                      onSelect={() => setToDelete(m)}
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
        title="Asset Maintenance"
        description="Schedule and track maintenance work on assets."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New maintenance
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
            {(enums.data?.maintenance_statuses ?? []).map((s) => (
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
        rowKey={(m) => m.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={Wrench}
            title={
              statusFilter !== 'all'
                ? 'No matching maintenance'
                : 'No maintenance records yet'
            }
            description={
              statusFilter !== 'all'
                ? 'Try adjusting your filter.'
                : 'Schedule maintenance to keep assets in good condition.'
            }
            action={
              canCreate && statusFilter === 'all' ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New maintenance
                </Button>
              ) : undefined
            }
          />
        }
      />

      <AssetMaintenanceFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        maintenance={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete maintenance record?"
        description={
          <>
            This will remove the maintenance record for{' '}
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
