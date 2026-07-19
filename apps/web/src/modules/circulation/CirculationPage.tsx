/** Library circulation: issue & return books and manage reservations. */
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BookMarked, BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { DataTable, type Column } from '@/components/DataTable';
import { Field, SelectInput, humanizeEnum } from '@/modules/academics/form-kit';
import { useBookOptions, useStudentOptions } from '@/modules/academics/lookups';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/toaster';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type {
  BookIssue,
  BookIssueStatus,
  BookReservation,
  ReservationStatus,
} from '@/types/api';
import {
  useCreateReservation,
  useIssueBook,
  useIssues,
  useReservations,
  useReturnBook,
} from './hooks';

export function CirculationPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Circulation"
        description="Issue and return books, manage reservations."
      />
      <Tabs defaultValue="issue">
        <TabsList>
          <TabsTrigger value="issue">Issue &amp; Return</TabsTrigger>
          <TabsTrigger value="reservations">Reservations</TabsTrigger>
        </TabsList>
        <TabsContent value="issue">
          <IssueReturnTab />
        </TabsContent>
        <TabsContent value="reservations">
          <ReservationsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Issue & Return                                                      */
/* ------------------------------------------------------------------ */

const issueSchema = z.object({
  book_id: z.string().min(1, 'Book is required'),
  student_id: z.string().min(1, 'Student is required'),
  due_date: z.string().min(1, 'Due date is required'),
  fine_per_day: z.coerce.number().min(0, 'Must be zero or more'),
});

type IssueFormValues = z.input<typeof issueSchema>;

const ISSUE_STATUS_VARIANT: Record<
  BookIssueStatus,
  'info' | 'success' | 'destructive'
> = {
  issued: 'info',
  returned: 'success',
  overdue: 'destructive',
};

function IssueReturnTab() {
  const perms = usePermissions();
  const canIssue = perms.has(PERMISSIONS.bookIssueCreate);
  const canReturn = perms.has(PERMISSIONS.bookIssueUpdate);

  const booksQuery = useBookOptions();
  const studentsQuery = useStudentOptions();
  const issueBook = useIssueBook();
  const returnBook = useReturnBook();

  const issuesQuery = useIssues({ page: 1, page_size: 50, status: 'issued' });

  const bookOptions = useMemo(
    () => (booksQuery.data ?? []).map((b) => ({ value: b.id, label: b.title })),
    [booksQuery.data],
  );
  const studentOptions = useMemo(
    () =>
      (studentsQuery.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.full_name} (${s.admission_number})`,
      })),
    [studentsQuery.data],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<IssueFormValues>({
    resolver: zodResolver(issueSchema),
    defaultValues: {
      book_id: '',
      student_id: '',
      due_date: '',
      fine_per_day: 0,
    },
  });

  const onSubmit = handleSubmit((values) => {
    issueBook.mutate(
      {
        book_id: values.book_id,
        student_id: values.student_id,
        due_date: values.due_date,
        fine_per_day: Number(values.fine_per_day),
      },
      {
        onSuccess: () => {
          toast.success('Book issued');
          reset();
        },
        onError: (err) =>
          toast.error('Could not issue book', {
            description: getErrorMessage(err),
          }),
      },
    );
  });

  function handleReturn(issue: BookIssue) {
    returnBook.mutate(
      { id: issue.id, body: {} },
      {
        onSuccess: (data) =>
          toast.success(`Returned. Fine: ${data.fine_amount}`),
        onError: (err) =>
          toast.error('Could not return book', {
            description: getErrorMessage(err),
          }),
      },
    );
  }

  const columns: Column<BookIssue>[] = [
    {
      id: 'book',
      header: 'Book',
      cell: (i) => i.book_copy?.accession_number ?? '—',
    },
    {
      id: 'student',
      header: 'Student',
      cell: (i) => i.student?.full_name ?? '—',
    },
    {
      id: 'due_date',
      header: 'Due date',
      cell: (i) => i.due_date ?? '—',
    },
    {
      id: 'status',
      header: 'Status',
      cell: (i) => (
        <Badge variant={ISSUE_STATUS_VARIANT[i.status]}>
          {humanizeEnum(i.status)}
        </Badge>
      ),
    },
    {
      id: 'action',
      header: '',
      align: 'right',
      cell: (i) =>
        canReturn ? (
          <Button
            size="sm"
            variant="outline"
            loading={returnBook.isPending && returnBook.variables?.id === i.id}
            onClick={() => handleReturn(i)}
          >
            Return
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      {canIssue && (
        <form
          onSubmit={onSubmit}
          noValidate
          className="rounded-xl border border-border bg-card p-5 shadow-sm"
        >
          <h2 className="text-base font-semibold">Issue a book</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            An available copy is picked automatically for the selected book.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="Book" error={errors.book_id?.message}>
              <Controller
                control={control}
                name="book_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value}
                    onChange={field.onChange}
                    options={bookOptions}
                    placeholder={
                      booksQuery.isLoading ? 'Loading books…' : 'Select a book…'
                    }
                    disabled={booksQuery.isLoading}
                  />
                )}
              />
            </Field>
            <Field label="Student" error={errors.student_id?.message}>
              <Controller
                control={control}
                name="student_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value}
                    onChange={field.onChange}
                    options={studentOptions}
                    placeholder={
                      studentsQuery.isLoading
                        ? 'Loading students…'
                        : 'Select a student…'
                    }
                    disabled={studentsQuery.isLoading}
                  />
                )}
              />
            </Field>
            <Field
              label="Due date"
              htmlFor="due_date"
              error={errors.due_date?.message}
            >
              <Input
                id="due_date"
                type="date"
                invalid={!!errors.due_date}
                {...register('due_date')}
              />
            </Field>
            <Field
              label="Fine per day"
              htmlFor="fine_per_day"
              error={errors.fine_per_day?.message}
            >
              <Input
                id="fine_per_day"
                type="number"
                min={0}
                step="0.01"
                invalid={!!errors.fine_per_day}
                {...register('fine_per_day')}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="submit" loading={issueBook.isPending}>
              Issue book
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h2 className="text-base font-semibold">Currently issued</h2>
        <DataTable
          columns={columns}
          data={issuesQuery.data?.items ?? []}
          loading={issuesQuery.isLoading}
          rowKey={(i) => i.id}
          empty={
            <EmptyState
              icon={BookOpen}
              title="No books issued"
              description="Books currently on loan will appear here."
            />
          }
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reservations                                                        */
/* ------------------------------------------------------------------ */

const reservationSchema = z.object({
  book_id: z.string().min(1, 'Book is required'),
  student_id: z.string().min(1, 'Student is required'),
});

type ReservationFormValues = z.infer<typeof reservationSchema>;

const RESERVATION_STATUS_VARIANT: Record<
  ReservationStatus,
  'info' | 'success' | 'secondary' | 'warning'
> = {
  pending: 'info',
  fulfilled: 'success',
  cancelled: 'secondary',
  expired: 'warning',
};

function ReservationsTab() {
  const perms = usePermissions();
  const canCreate = perms.has(PERMISSIONS.bookIssueCreate);

  const booksQuery = useBookOptions();
  const studentsQuery = useStudentOptions();
  const createReservation = useCreateReservation();

  const reservationsQuery = useReservations({ page: 1, page_size: 50 });

  const bookOptions = useMemo(
    () => (booksQuery.data ?? []).map((b) => ({ value: b.id, label: b.title })),
    [booksQuery.data],
  );
  const studentOptions = useMemo(
    () =>
      (studentsQuery.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.full_name} (${s.admission_number})`,
      })),
    [studentsQuery.data],
  );

  const {
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationSchema),
    defaultValues: { book_id: '', student_id: '' },
  });

  const onSubmit = handleSubmit((values) => {
    createReservation.mutate(values, {
      onSuccess: () => {
        toast.success('Reservation created');
        reset();
      },
      onError: (err) =>
        toast.error('Could not create reservation', {
          description: getErrorMessage(err),
        }),
    });
  });

  const columns: Column<BookReservation>[] = [
    {
      id: 'book',
      header: 'Book',
      cell: (r) => r.book?.title ?? '—',
    },
    {
      id: 'student',
      header: 'Student',
      cell: (r) => r.student?.full_name ?? '—',
    },
    {
      id: 'status',
      header: 'Status',
      cell: (r) => (
        <Badge variant={RESERVATION_STATUS_VARIANT[r.status]}>
          {humanizeEnum(r.status)}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {canCreate && (
        <form
          onSubmit={onSubmit}
          noValidate
          className="rounded-xl border border-border bg-card p-5 shadow-sm"
        >
          <h2 className="text-base font-semibold">Reserve a book</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Book" error={errors.book_id?.message}>
              <Controller
                control={control}
                name="book_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value}
                    onChange={field.onChange}
                    options={bookOptions}
                    placeholder={
                      booksQuery.isLoading ? 'Loading books…' : 'Select a book…'
                    }
                    disabled={booksQuery.isLoading}
                  />
                )}
              />
            </Field>
            <Field label="Student" error={errors.student_id?.message}>
              <Controller
                control={control}
                name="student_id"
                render={({ field }) => (
                  <SelectInput
                    value={field.value}
                    onChange={field.onChange}
                    options={studentOptions}
                    placeholder={
                      studentsQuery.isLoading
                        ? 'Loading students…'
                        : 'Select a student…'
                    }
                    disabled={studentsQuery.isLoading}
                  />
                )}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="submit" loading={createReservation.isPending}>
              Reserve
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h2 className="text-base font-semibold">Reservations</h2>
        <DataTable
          columns={columns}
          data={reservationsQuery.data?.items ?? []}
          loading={reservationsQuery.isLoading}
          rowKey={(r) => r.id}
          empty={
            <EmptyState
              icon={BookMarked}
              title="No reservations"
              description="Book reservations will appear here."
            />
          }
        />
      </div>
    </div>
  );
}
