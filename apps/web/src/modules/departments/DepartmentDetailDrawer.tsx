import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Building2, CalendarDays, Hash, UserRound } from 'lucide-react';
import { DrawerContent } from '@/components/ui/drawer';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useDepartment } from './hooks';
import { formatDate } from '@/utils/format';
import type { Department } from '@/types/api';

export function DepartmentDetailDrawer({
  departmentId,
  fallback,
  open,
  onOpenChange,
}: {
  departmentId: string | null;
  fallback?: Department | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const query = useDepartment(open ? (departmentId ?? undefined) : undefined);
  const dept = query.data ?? fallback ?? null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" aria-describedby={undefined} className="p-0">
        {!dept ? (
          <div className="space-y-4 p-6">
            <DialogPrimitive.Title className="sr-only">
              Department details
            </DialogPrimitive.Title>
            <Skeleton className="size-14 rounded-xl" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <div className="relative overflow-hidden border-b border-border p-6">
              <div className="pointer-events-none absolute -right-10 -top-16 size-40 rounded-full bg-primary/15 blur-3xl" />
              <div className="relative flex items-start gap-4">
                <div className="flex size-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Building2 className="size-6" />
                </div>
                <div className="min-w-0 pt-1">
                  <DialogPrimitive.Title className="truncate text-xl font-semibold">
                    {dept.name}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="truncate text-sm text-muted-foreground">
                    {dept.code}
                  </DialogPrimitive.Description>
                  <div className="mt-2">
                    <Badge variant={dept.is_active ? 'success' : 'secondary'}>
                      {dept.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {dept.description && (
                <>
                  <section>
                    <h4 className="mb-1.5 text-sm font-semibold">Description</h4>
                    <p className="text-sm text-muted-foreground">
                      {dept.description}
                    </p>
                  </section>
                  <Separator />
                </>
              )}

              <section className="space-y-3">
                <InfoRow
                  icon={UserRound}
                  label="Head teacher"
                  value={dept.head_teacher?.full_name ?? '—'}
                />
                <InfoRow icon={Hash} label="Code" value={dept.code} />
                <InfoRow
                  icon={CalendarDays}
                  label="Created"
                  value={formatDate(dept.created_at)}
                />
              </section>
            </div>
          </div>
        )}
      </DrawerContent>
    </DialogPrimitive.Root>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Building2;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
