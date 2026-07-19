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
import { useBookOptions, useLibraryEnums } from '@/modules/academics/lookups';
import { useCreateBookCopy, useUpdateBookCopy } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { BookCopy, BookCopyStatus } from '@/types/api';

const schema = z.object({
  book_id: z.string().min(1, 'Book is required'),
  accession_number: z.string().min(1, 'Accession number is required').max(80),
  status: z.string().min(1, 'Status is required'),
  shelf: z.string().max(80).optional(),
});

type FormValues = z.infer<typeof schema>;

export function BookCopyFormDialog({
  open,
  onOpenChange,
  copy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  copy?: BookCopy | null;
}) {
  const isEdit = !!copy;
  const createMut = useCreateBookCopy();
  const updateMut = useUpdateBookCopy();
  const books = useBookOptions();
  const enums = useLibraryEnums();

  const bookOptions = useMemo(
    () =>
      (books.data ?? []).map((bk) => ({
        value: bk.id,
        label: bk.title,
      })),
    [books.data],
  );

  const statusOptions = useMemo(
    () =>
      (enums.data?.book_copy_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [enums.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      book_id: copy?.book_id ?? '',
      accession_number: copy?.accession_number ?? '',
      status: copy?.status ?? 'available',
      shelf: copy?.shelf ?? '',
    }),
    [copy],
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
      book_id: values.book_id,
      accession_number: values.accession_number,
      status: values.status as BookCopyStatus,
      shelf: values.shelf || null,
    };
    if (isEdit && copy) {
      updateMut.mutate(
        { id: copy.id, body },
        {
          onSuccess: () => {
            toast.success('Book copy updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Book copy created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create book copy', {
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
            {isEdit ? 'Edit book copy' : 'New book copy'}
          </DialogTitle>
          <DialogDescription>
            Track a physical copy of a book with its accession number.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Book" error={errors.book_id?.message}>
            <Controller
              control={control}
              name="book_id"
              render={({ field }) => (
                <SelectInput
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={bookOptions}
                  placeholder="Select a book…"
                />
              )}
            />
          </Field>

          <Field
            label="Accession number"
            htmlFor="accession_number"
            error={errors.accession_number?.message}
          >
            <Input
              id="accession_number"
              placeholder="ACC-00123"
              invalid={!!errors.accession_number}
              {...register('accession_number')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Status" error={errors.status?.message}>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={statusOptions}
                    placeholder="Select a status…"
                  />
                )}
              />
            </Field>
            <Field label="Shelf" htmlFor="shelf" error={errors.shelf?.message}>
              <Input
                id="shelf"
                placeholder="Optional"
                invalid={!!errors.shelf}
                {...register('shelf')}
              />
            </Field>
          </div>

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
              {isEdit ? 'Save changes' : 'Create copy'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
