import * as DialogPrimitive from '@radix-ui/react-dialog';
import { CalendarCheck, CalendarDays, CalendarRange, Hash } from 'lucide-react';
import { DrawerContent } from '@/components/ui/drawer';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useAcademicYear } from './hooks';
import { formatDate } from '@/utils/format';
import type { AcademicYear } from '@/types/api';

export function AcademicYearDetailDrawer({
  academicYearId,
  fallback,
  open,
  onOpenChange,
}: {
  academicYearId: string | null;
  fallback?: AcademicYear | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const query = useAcademicYear(open ? (academicYearId ?? undefined) : undefined);
  const year = query.data ?? fallback ?? null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" aria-describedby={undefined} className="p-0">
        {!year ? (
          <div className="space-y-4 p-6">
            <DialogPrimitive.Title className="sr-only">
              Academic year details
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
                  <CalendarRange className="size-6" />
                </div>
                <div className="min-w-0 pt-1">
                  <DialogPrimitive.Title className="truncate text-xl font-semibold">
                    {year.name}
                  </DialogPrimitive.Title>
                  {year.code && (
                    <DialogPrimitive.Description className="truncate text-sm text-muted-foreground">
                      {year.code}
                    </DialogPrimitive.Description>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {year.is_current && (
                      <Badge variant="success">
                        <CalendarCheck />
                        Current
                      </Badge>
                    )}
                    <Badge variant={year.is_active ? 'success' : 'secondary'}>
                      {year.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {year.description && (
                <>
                  <section>
                    <h4 className="mb-1.5 text-sm font-semibold">Description</h4>
                    <p className="text-sm text-muted-foreground">
                      {year.description}
                    </p>
                  </section>
                  <Separator />
                </>
              )}

              <section className="space-y-3">
                <InfoRow
                  icon={CalendarDays}
                  label="Start date"
                  value={formatDate(year.start_date)}
                />
                <InfoRow
                  icon={CalendarDays}
                  label="End date"
                  value={formatDate(year.end_date)}
                />
                {year.code && (
                  <InfoRow icon={Hash} label="Code" value={year.code} />
                )}
                <InfoRow
                  icon={CalendarDays}
                  label="Created"
                  value={formatDate(year.created_at)}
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
  icon: typeof CalendarDays;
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
