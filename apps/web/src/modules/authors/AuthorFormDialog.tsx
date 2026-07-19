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
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toaster';
import { Field } from '@/modules/academics/form-kit';
import { useCreateAuthor, useUpdateAuthor } from './hooks';
import { getErrorMessage } from '@/utils/guards';
import type { Author } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(160),
  bio: z.string().max(2000).optional(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function AuthorFormDialog({
  open,
  onOpenChange,
  author,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  author?: Author | null;
}) {
  const isEdit = !!author;
  const createMut = useCreateAuthor();
  const updateMut = useUpdateAuthor();

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: author?.name ?? '',
      bio: author?.bio ?? '',
      is_active: author?.is_active ?? true,
    }),
    [author],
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
      bio: values.bio || undefined,
    };
    if (isEdit && author) {
      updateMut.mutate(
        { id: author.id, body: { ...body, is_active: values.is_active } },
        {
          onSuccess: () => {
            toast.success('Author updated');
            onOpenChange(false);
          },
          onError: (err) =>
            toast.error('Update failed', { description: getErrorMessage(err) }),
        },
      );
    } else {
      createMut.mutate(body, {
        onSuccess: () => {
          toast.success('Author created');
          onOpenChange(false);
        },
        onError: (err) =>
          toast.error('Could not create author', {
            description: getErrorMessage(err),
          }),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit author' : 'New author'}</DialogTitle>
          <DialogDescription>
            Maintain the authors credited on library books.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <Input
              id="name"
              placeholder="Jane Austen"
              invalid={!!errors.name}
              {...register('name')}
            />
          </Field>

          <Field label="Bio" htmlFor="bio">
            <textarea
              id="bio"
              rows={4}
              placeholder="Optional biography…"
              className="flex w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              {...register('bio')}
            />
          </Field>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">
                  Inactive authors are hidden from selection.
                </p>
              </div>
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          )}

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
              {isEdit ? 'Save changes' : 'Create author'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
