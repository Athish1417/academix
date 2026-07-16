import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  CalendarDays,
  Droplet,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { DrawerContent } from '@/components/ui/drawer';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useStudent } from './hooks';
import { formatDate } from '@/utils/format';
import type { Student } from '@/types/api';

export function StudentDetailDrawer({
  studentId,
  fallback,
  open,
  onOpenChange,
}: {
  studentId: string | null;
  fallback?: Student | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const query = useStudent(open ? (studentId ?? undefined) : undefined);
  const student = query.data ?? fallback ?? null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" aria-describedby={undefined} className="p-0">
        {!student ? (
          <div className="space-y-4 p-6">
            <DialogPrimitive.Title className="sr-only">
              Student details
            </DialogPrimitive.Title>
            <Skeleton className="size-16 rounded-full" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : (
          <div className="flex h-full flex-col">
            {/* Header */}
            <div className="relative overflow-hidden border-b border-border p-6">
              <div className="pointer-events-none absolute -right-10 -top-16 size-40 rounded-full bg-primary/15 blur-3xl" />
              <div className="relative flex items-start gap-4">
                <UserAvatar name={student.full_name} className="size-16 text-lg" />
                <div className="min-w-0 pt-1">
                  <DialogPrimitive.Title className="truncate text-xl font-semibold">
                    {student.full_name}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="truncate text-sm text-muted-foreground">
                    {student.admission_number}
                  </DialogPrimitive.Description>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        student.enrollment_status === 'enrolled'
                          ? 'success'
                          : 'secondary'
                      }
                    >
                      {humanizeEnum(student.enrollment_status)}
                    </Badge>
                    {student.roll_number && (
                      <Badge variant="outline">Roll {student.roll_number}</Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Academic */}
              <section className="space-y-3">
                <InfoRow
                  icon={GraduationCap}
                  label="Program"
                  value={student.program?.name ?? '—'}
                />
                <InfoRow
                  icon={Mail}
                  label="Email"
                  value={student.email ?? '—'}
                />
                <InfoRow
                  icon={Phone}
                  label="Phone"
                  value={student.phone ?? '—'}
                />
                <InfoRow
                  icon={UserIcon}
                  label="Gender"
                  value={student.gender ? humanizeEnum(student.gender) : '—'}
                />
                <InfoRow
                  icon={CalendarDays}
                  label="Date of birth"
                  value={formatDate(student.date_of_birth)}
                />
                <InfoRow
                  icon={Droplet}
                  label="Blood group"
                  value={student.blood_group ?? '—'}
                />
                <InfoRow
                  icon={MapPin}
                  label="Address"
                  value={student.address ?? '—'}
                />
              </section>

              <Separator />

              {/* Guardians */}
              <section>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <Users className="size-4 text-primary" />
                  Guardians ({student.parents.length})
                </h4>
                {student.parents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No guardians linked.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {student.parents.map((p) => (
                      <Badge key={p.id} variant="outline">
                        {p.full_name}
                      </Badge>
                    ))}
                  </div>
                )}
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
  icon: typeof Mail;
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
