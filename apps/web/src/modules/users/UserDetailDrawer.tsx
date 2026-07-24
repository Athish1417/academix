import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Building2,
  CalendarDays,
  Cake,
  Clock,
  IdCard,
  Mail,
  MapPin,
  Network,
  Phone,
  ShieldCheck,
  KeyRound,
  UserRound,
} from 'lucide-react';
import { DrawerContent } from '@/components/ui/drawer';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useUser } from './hooks';
import { humanizeEnum } from '@/modules/academics/form-kit';
import { formatDate, formatRelativeTime } from '@/utils/format';
import { resourceLabel } from '@/constants/roles';
import type { User } from '@/types/api';

export function UserDetailDrawer({
  userId,
  fallback,
  open,
  onOpenChange,
}: {
  userId: string | null;
  fallback?: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const query = useUser(open ? (userId ?? undefined) : undefined);
  const user = query.data ?? fallback ?? null;

  // Group permissions by resource for a scannable list.
  const grouped = (user?.permissions ?? []).reduce<Record<string, string[]>>(
    (acc, code) => {
      const [resource, action] = code.split(':');
      (acc[resource] ??= []).push(action);
      return acc;
    },
    {},
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" aria-describedby={undefined} className="p-0">
        {!user ? (
          <div className="space-y-4 p-6">
            <DialogPrimitive.Title className="sr-only">
              User details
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
                <UserAvatar
                  name={user.full_name}
                  src={user.avatar_url}
                  className="size-16 text-lg"
                />
                <div className="min-w-0 pt-1">
                  <DialogPrimitive.Title className="truncate text-xl font-semibold">
                    {user.full_name}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="truncate text-sm text-muted-foreground">
                    {user.email}
                  </DialogPrimitive.Description>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge variant={user.is_active ? 'success' : 'secondary'}>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                    {user.is_super_admin && (
                      <Badge variant="info">
                        <ShieldCheck />
                        Full Access
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Contact & meta */}
              <section className="space-y-3">
                <InfoRow icon={Mail} label="Email" value={user.email} />
                <InfoRow
                  icon={Phone}
                  label="Phone"
                  value={user.phone ?? '—'}
                />
                <InfoRow
                  icon={Building2}
                  label="Institution"
                  value={user.institution?.name ?? '—'}
                />
                <InfoRow
                  icon={Network}
                  label="Department"
                  value={user.department?.name ?? '—'}
                />
                {(user.employee_id || user.student_registration_number) && (
                  <InfoRow
                    icon={IdCard}
                    label={user.employee_id ? 'Employee ID' : 'Registration No.'}
                    value={
                      user.employee_id ??
                      user.student_registration_number ??
                      '—'
                    }
                  />
                )}
                {user.gender && (
                  <InfoRow
                    icon={UserRound}
                    label="Gender"
                    value={humanizeEnum(user.gender)}
                  />
                )}
                {user.date_of_birth && (
                  <InfoRow
                    icon={Cake}
                    label="Date of birth"
                    value={formatDate(user.date_of_birth)}
                  />
                )}
                {user.address && (
                  <InfoRow icon={MapPin} label="Address" value={user.address} />
                )}
                <InfoRow
                  icon={Clock}
                  label="Last login"
                  value={formatRelativeTime(user.last_login_at)}
                />
                <InfoRow
                  icon={CalendarDays}
                  label="Member since"
                  value={formatDate(user.created_at)}
                />
              </section>

              <Separator />

              {/* Roles */}
              <section>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="size-4 text-primary" />
                  Roles ({user.roles.length})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {user.roles.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No roles assigned.
                    </p>
                  )}
                  {user.roles.map((role) => (
                    <Badge key={role.id} variant="outline">
                      {role.label}
                    </Badge>
                  ))}
                </div>
              </section>

              <Separator />

              {/* Permissions */}
              <section>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <KeyRound className="size-4 text-primary" />
                  Effective permissions ({user.permissions.length})
                </h4>
                {user.is_super_admin ? (
                  <p className="rounded-lg border border-dashed border-border bg-muted/30 p-3 text-sm text-muted-foreground">
                    Super admin bypasses all permission checks (implicit
                    <span className="mx-1 font-mono">*</span>).
                  </p>
                ) : Object.keys(grouped).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No permissions granted.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(grouped).map(([resource, actions]) => (
                      <div key={resource}>
                        <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                          {resourceLabel(resource)}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {actions.map((action) => (
                            <span
                              key={action}
                              className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs text-secondary-foreground"
                            >
                              {action}
                            </span>
                          ))}
                        </div>
                      </div>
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
