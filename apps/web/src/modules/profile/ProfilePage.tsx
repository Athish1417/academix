import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Camera, IdCard, Save, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { Field, SelectInput, humanizeEnum } from '@/modules/academics/form-kit';
import { useAuth } from '@/hooks/useAuth';
import { useProfile, useUpdateProfile } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Gender, ProfileUpdateRequest } from '@/types/api';

const GENDERS: Gender[] = ['male', 'female', 'other'];

const schema = z.object({
  first_name: z.string().max(120).optional(),
  last_name: z.string().max(120).optional(),
  phone: z.string().max(50).optional(),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  address: z.string().max(500).optional(),
});

type FormValues = z.infer<typeof schema>;

export function ProfilePage() {
  const { user: authUser, refreshMe } = useAuth();
  // Prefer a fresh /profile fetch; fall back to the session user for instant paint.
  const { data, isLoading } = useProfile();
  const profile = data ?? authUser;
  const updateProfile = useUpdateProfile();

  const defaultValues = useMemo<FormValues>(
    () => ({
      first_name: profile?.first_name ?? '',
      last_name: profile?.last_name ?? '',
      phone: profile?.phone ?? '',
      gender: profile?.gender ?? '',
      date_of_birth: profile?.date_of_birth ?? '',
      address: profile?.address ?? '',
    }),
    [profile],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const onSubmit = handleSubmit((values) => {
    const body: ProfileUpdateRequest = {
      first_name: values.first_name?.trim() || null,
      last_name: values.last_name?.trim() || null,
      phone: values.phone?.trim() || null,
      gender: (values.gender as Gender) || null,
      date_of_birth: values.date_of_birth || null,
      address: values.address?.trim() || null,
    };
    updateProfile.mutate(body, {
      onSuccess: async () => {
        toast.success('Profile updated');
        // Keep the navbar/avatar and cached session in sync.
        await refreshMe();
      },
      onError: (err) =>
        toast.error('Could not update profile', {
          description: getErrorMessage(err),
        }),
    });
  });

  if (isLoading && !profile) {
    return (
      <div className="space-y-6">
        <PageHeader title="My profile" description="View and edit your personal information." />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My profile"
        description="View and edit your personal information."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Identity summary */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IdCard className="size-4 text-primary" />
              Account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="relative">
                <UserAvatar
                  name={profile?.full_name ?? 'User'}
                  src={profile?.profile_photo ?? profile?.avatar_url}
                  className="size-20 text-xl"
                />
                <button
                  type="button"
                  onClick={() =>
                    toast.info('Avatar upload arrives in a later phase.')
                  }
                  className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground"
                  aria-label="Upload avatar"
                >
                  <Camera className="size-4" />
                </button>
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{profile?.full_name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {profile?.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {profile?.is_super_admin && (
                <Badge variant="info">
                  <ShieldCheck />
                  Full Access
                </Badge>
              )}
              {profile?.role && (
                <Badge variant="outline">{profile.role.label}</Badge>
              )}
              <Badge variant={profile?.is_active ? 'success' : 'secondary'}>
                {profile?.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>

            <Separator />

            <div className="space-y-3 text-sm">
              <ReadOnlyRow
                icon={Building2}
                label="Institution"
                value={profile?.institution?.name ?? '—'}
              />
              <ReadOnlyRow
                icon={IdCard}
                label="Department"
                value={profile?.department?.name ?? '—'}
                hint="Managed by your administrator"
              />
            </div>
          </CardContent>
        </Card>

        {/* Editable personal info */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="First name" htmlFor="first_name" error={errors.first_name?.message}>
                  <Input id="first_name" placeholder="Jane" {...register('first_name')} />
                </Field>
                <Field label="Last name" htmlFor="last_name" error={errors.last_name?.message}>
                  <Input id="last_name" placeholder="Doe" {...register('last_name')} />
                </Field>
              </div>

              <Field label="Email" htmlFor="email" hint="Contact an administrator to change your email.">
                <Input id="email" type="email" value={profile?.email ?? ''} disabled readOnly />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone" htmlFor="phone" error={errors.phone?.message}>
                  <Input id="phone" placeholder="+1 555 000 1234" {...register('phone')} />
                </Field>
                <Field label="Gender" error={errors.gender?.message}>
                  <Controller
                    control={control}
                    name="gender"
                    render={({ field }) => (
                      <SelectInput
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        emptyLabel="Unspecified"
                        placeholder="Select gender"
                        options={GENDERS.map((g) => ({
                          value: g,
                          label: humanizeEnum(g),
                        }))}
                      />
                    )}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date of birth" htmlFor="date_of_birth" error={errors.date_of_birth?.message}>
                  <Input id="date_of_birth" type="date" {...register('date_of_birth')} />
                </Field>
                <Field label="Address" htmlFor="address" error={errors.address?.message}>
                  <Input id="address" placeholder="Street, city" {...register('address')} />
                </Field>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  loading={updateProfile.isPending}
                  disabled={!isDirty}
                  className="min-w-32"
                >
                  <Save className="size-4" />
                  Save profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ReadOnlyRow({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Building2;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}
