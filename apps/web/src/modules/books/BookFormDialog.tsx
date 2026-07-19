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
import {
  Field,
  SelectInput,
  MultiChipSelect,
} from '@/modules/academics/form-kit';
import {
  useBookCategoryOptions,
  usePublisherOptions,
  useAuthorOptions,
} from '@/modules/academics/lookups';
import { useCreateBook, useUpdateBook } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Book } from '@/types/api';

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(240),
  isbn: z.string().max(40).optional(),
  edition: z.string().max(80).optional(),
  description: z.string().max(1000).optional(),
  book_category_id: z.string().optional(),
  publisher_id: z.string().optional(),
  author_ids: z.array(z.string()),
});

type FormValues = z.infer<typeof schema>;

export function BookFormDialog({
  open,
  onOpenChange,
  book,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book?: Book | null;
}) {
  const isEdit = !!book;
  const createMut = useCreateBook();
  const updateMut = useUpdateBook();
  const categories = useBookCategoryOptions();
  const publishers = usePublisherOptions();
  const authors = useAuthorOptions();

  const categoryOptions = useMemo(
    () =>
      (categories.data ?? []).map((c) => ({
        value: c.id,
        label: `${c.name} (${c.code})`,
      })),
    [categories.data],
  );

  const publisherOptions = useMemo(
    () =>
      (publishers.data ?? []).map((p) => ({
        value: p.id,
        label: p.name,
      })),
    [publishers.data],
  );

  const authorOptions = useMemo(
    () =>
      (authors.data ?? []).map((a) => ({
        value: a.id,
        label: a.name,
      })),
    [authors.data],
  );

  const defaultValues = useMemo<FormValues>(
    () => ({
      title: book?.title ?? '',
      isbn: book?.isbn ?? '',
      edition: book?.edition ?? '',
      description: book?.description ?? '',
      book_category_id: book?.book_category_id ?? '',
      publisher_id: book?.publisher_id ?? '',
      author_ids: book?.authors.map((a) => a.id) ?? [],
    }),
    [book],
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
      title: values.title,
      isbn: values.isbn || null,
      edition: values.edition || null,
      description: values.description || undefined,
      book_category_id: values.book_category_id || null,
      publisher_id: values.publisher_id || null,
      author_ids: values.author_ids,
    };
    if (isEdit && book) {
      updateMut.mutate(
        { id: book.id, body },
        {
          onSuccess: () => {
            toast.success('Book updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Book created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create book', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit book' : 'New book'}</DialogTitle>
          <DialogDescription>
            Catalog a title with its category, publisher and authors.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Title" htmlFor="title" error={errors.title?.message}>
            <Input
              id="title"
              placeholder="Pride and Prejudice"
              invalid={!!errors.title}
              {...register('title')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ISBN" htmlFor="isbn" error={errors.isbn?.message}>
              <Input
                id="isbn"
                placeholder="Optional"
                invalid={!!errors.isbn}
                {...register('isbn')}
              />
            </Field>
            <Field
              label="Edition"
              htmlFor="edition"
              error={errors.edition?.message}
            >
              <Input
                id="edition"
                placeholder="Optional"
                invalid={!!errors.edition}
                {...register('edition')}
              />
            </Field>
          </div>

          <Field label="Description" htmlFor="description">
            <textarea
              id="description"
              rows={3}
              placeholder="Optional summary…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('description')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" error={errors.book_category_id?.message}>
              <Controller
                control={control}
                name="book_category_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={categoryOptions}
                    emptyLabel="No category"
                    placeholder="Select a category…"
                  />
                )}
              />
            </Field>
            <Field label="Publisher" error={errors.publisher_id?.message}>
              <Controller
                control={control}
                name="publisher_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={publisherOptions}
                    emptyLabel="No publisher"
                    placeholder="Select a publisher…"
                  />
                )}
              />
            </Field>
          </div>

          <Field
            label="Authors"
            hint="Credit one or more authors for this title."
            error={errors.author_ids?.message}
          >
            <Controller
              control={control}
              name="author_ids"
              render={({ field }) => (
                <MultiChipSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={authorOptions}
                  emptyText="No authors available."
                />
              )}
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
              {isEdit ? 'Save changes' : 'Create book'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
