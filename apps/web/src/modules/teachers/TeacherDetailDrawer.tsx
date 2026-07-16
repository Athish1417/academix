import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Building2,
  CalendarDays,
  GraduationCap,
  Mail,
  Phone,
  User as UserIcon,
  BriefcaseBusiness,
} from 'lucide-react';
import { DrawerContent } from '@/components/ui/drawer';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { useTeacher } from './hooks';
import { formatDate } from '@/utils/format';
import type { Teacher } from '@/types/api';

export function TeacherDetailDrawer({
  teacherId,
  fallback,
  open,
  onOpenChange,
}: {
  teacherId: string | null;
  fallback?: Teacher | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const query = useTeacher(open ? (teacherId ?? undefined) : undefined);
  const teacher = query.data ?? fallback ?? null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" aria-describedby={undefined} className="p-0">
        {!teacher ? (
          <div className="space-y-4 p-6">
            <DialogPrimitive.Title className="sr-only">
              Teacher details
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
                <UserAvatar name={teacher.full_name} className="size-16 text-lg" />
                <div className="min-w-0 pt-1">
                  <DialogPrimitive.Title className="truncate text-xl font-semibold">
                    {teacher.full_name}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="truncate text-sm text-muted-foreground">
                    {teacher.employee_code}
                  </DialogPrimitive.Description>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        teacher.status === 'active' ? 'success' : 'secondary'
                      }
                    >
                      {humanizeEnum(teacher.status)}
                    </Badge>
                    {teacher.designation && (
                      <Badge variant="outline">{teacher.designation}</Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Contact */}
              <section className="space-y-3">
                <InfoRow icon={Mail} label="Email" value={teacher.email ?? '—'} />
                <InfoRow icon={Phone} label="Phone" value={teacher.phone ?? '—'} />
                <InfoRow
                  icon={UserIcon}
                  label="Gender"
                  value={teacher.gender ? humanizeEnum(teacher.gender) : '—'}
                />
                <InfoRow
                  icon={Building2}
                  label="Department"
                  value={teacher.department?.name ?? '—'}
                />
              </section>

              <Separator />

              {/* Professional */}
              <section className="space-y-3">
                <InfoRow
                  icon={GraduationCap}
                  label="Qualification"
                  value={teacher.qualification ?? '—'}
                />
                <InfoRow
                  icon={BriefcaseBusiness}
                  label="Designation"
                  value={teacher.designation ?? '—'}
                />
                <InfoRow
                  icon={CalendarDays}
                  label="Date of birth"
                  value={formatDate(teacher.date_of_birth)}
                />
                <InfoRow
                  icon={CalendarDays}
                  label="Date of joining"
                  value={formatDate(teacher.date_of_joining)}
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
