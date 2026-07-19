import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { Field, SelectInput, humanizeEnum } from '@/modules/academics/form-kit';
import {
  useTeacherOptions,
  useFacilitiesEnums,
} from '@/modules/academics/lookups';
import { useCreateHostelBuilding, useUpdateHostelBuilding } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { HostelBuilding, HostelGender } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  code: z.string().min(1, 'Code is required').max(40),
  gender: z.string().min(1, 'Gender is required'),
  warden_id: z.string().optional(),
  monthly_fee: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof schema>;

export function HostelBuildingFormDialog({
  open,
  onOpenChange,
  building,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  building?: HostelBuilding | null;
}) {
  const isEdit = !!building;
  const createMut = useCreateHostelBuilding();
  const updateMut = useUpdateHostelBuilding();
  const teachers = useTeacherOptions();
  const facilities = useFacilitiesEnums();

  const teacherOptions = useMemo(
    () =>
      (teachers.data ?? []).map((t) => ({
        value: t.id,
        label: `${t.full_name} (${t.employee_code})`,
      })),
    [teachers.data],
  );

  const genderOptions = useMemo(
    () =>
      (facilities.data?.hostel_genders ?? []).map((g) => ({
        value: g,
        label: humanizeEnum(g),
      })),
    [facilities.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: building?.name ?? '',
      code: building?.code ?? '',
      gender: building?.gender ?? 'co_ed',
      warden_id: building?.warden_id ?? '',
      monthly_fee: building?.monthly_fee ?? 0,
    }),
    [building],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });

  useEffect(() => {
    if (open) reset(defaultValues);
  }, [open, defaultValues, reset]);

  const pending = createMut.isPending || updateMut.isPending;

  const onSubmit = handleSubmit((values) => {
    const body = {
      name: values.name,
      code: values.code,
      gender: values.gender as HostelGender,
      warden_id: values.warden_id || null,
      monthly_fee: values.monthly_fee,
    };
    if (isEdit && building) {
      updateMut.mutate(
        { id: building.id, body },
        {
          onSuccess: () => {
            toast.success('Hostel building updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Hostel building created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create hostel building', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit hostel building' : 'New hostel building'}
          </DialogTitle>
          <DialogDescription>
            Residential blocks that hold floors, rooms and beds.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name" error={errors.name?.message}>
              <Input
                id="name"
                placeholder="Sunrise Block"
                invalid={!!errors.name}
                {...register('name')}
              />
            </Field>
            <Field label="Code" htmlFor="code" error={errors.code?.message}>
              <Input
                id="code"
                placeholder="SUN"
                invalid={!!errors.code}
                {...register('code')}
              />
            </Field>
          </div>

          <Field label="Gender" error={errors.gender?.message}>
            <Controller
              control={control}
              name="gender"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={genderOptions}
                  placeholder="Select gender…"
                />
              )}
            />
          </Field>

          <Field label="Warden">
            <Controller
              control={control}
              name="warden_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={teacherOptions}
                  emptyLabel="No warden"
                  placeholder="Select a teacher…"
                />
              )}
            />
          </Field>

          <Field
            label="Monthly fee"
            htmlFor="monthly_fee"
            error={errors.monthly_fee?.message}
          >
            <Input
              id="monthly_fee"
              type="number"
              min={0}
              step="0.01"
              invalid={!!errors.monthly_fee}
              {...register('monthly_fee')}
            />
          </Field>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending} className="min-w-28">
              {isEdit ? 'Save changes' : 'Create building'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
