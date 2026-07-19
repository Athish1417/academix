import { useMemo, useState } from 'react';
import {
  MapPin,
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
import { RouteStopFormDialog } from './RouteStopFormDialog';
import { useRouteStops, useDeleteRouteStop } from './hooks';
import { useRouteOptions } from '@/modules/academics/lookups';
import { useDebounce } from '@/hooks/useDebounce';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { RouteStop, RouteStopListParams } from '@/types/api';

export function RouteStopsListPage() {
  const { has } = usePermissions();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<string | undefined>('sequence');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [routeFilter, setRouteFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RouteStop | null>(null);
  const [toDelete, setToDelete] = useState<RouteStop | null>(null);

  const routes = useRouteOptions();
  const routeMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of routes.data ?? []) map.set(r.id, r.name);
    return map;
  }, [routes.data]);

  const params = useMemo<RouteStopListParams>(
    () => ({
      page,
      page_size: 10,
      sort,
      search: search || undefined,
      route_id: routeFilter === 'all' ? undefined : routeFilter,
    }),
    [page, sort, search, routeFilter],
  );

  const { data, isLoading, isFetching } = useRouteStops(params);
  const deleteMut = useDeleteRouteStop();

  const canCreate = has(PERMISSIONS.routeCreate);
  const canUpdate = has(PERMISSIONS.routeUpdate);
  const canDelete = has(PERMISSIONS.routeDelete);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (s: RouteStop) => {
    setEditing(s);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Route stop deleted');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const columns: Column<RouteStop>[] = [
    {
      id: 'name',
      header: 'Stop',
      cell: (s) => (
        <span className="font-medium text-foreground">{s.name}</span>
      ),
    },
    {
      id: 'route',
      header: 'Route',
      cell: (s) => (
        <span className="text-sm text-muted-foreground">
          {routeMap.get(s.route_id) ?? '—'}
        </span>
      ),
    },
    {
      id: 'sequence',
      header: 'Sequence',
      cell: (s) => (
        <span className="text-sm text-muted-foreground">{s.sequence}</span>
      ),
    },
    {
      id: 'pickup_time',
      header: 'Pickup time',
      cell: (s) => (
        <span className="text-sm text-muted-foreground">
          {s.pickup_time ?? '—'}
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
        title="Route Stops"
        description="Ordered pickup points along each transport route."
        actions={
          canCreate && (
            <Button variant="gradient" onClick={openCreate}>
              <Plus className="size-4" />
              New stop
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            placeholder="Search stops…"
            leftIcon={<Search />}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={routeFilter}
          onValueChange={(v) => {
            setRouteFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="All routes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All routes</SelectItem>
            {(routes.data ?? []).map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name}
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
        rowKey={(s) => s.id}
        onRowClick={canUpdate ? openEdit : undefined}
        skeletonRows={6}
        empty={
          <EmptyState
            icon={MapPin}
            title={search ? 'No matching stops' : 'No route stops yet'}
            description={
              search
                ? 'Try adjusting your search.'
                : 'Add pickup points to a route.'
            }
            action={
              canCreate && !search ? (
                <Button variant="gradient" onClick={openCreate}>
                  <Plus className="size-4" />
                  New stop
                </Button>
              ) : undefined
            }
          />
        }
      />

      <RouteStopFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        stop={editing}
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete route stop?"
        description={
          <>
            This will remove{' '}
            <span className="font-medium text-foreground">
              {toDelete?.name}
            </span>
            {' '}from the route.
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
