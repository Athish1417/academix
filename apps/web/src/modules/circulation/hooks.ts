/** React Query hooks for the Library circulation module. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  BookIssueListParams,
  BookReservationListParams,
  BookReturnRequest,
} from '@/types/api';
import { circulationService } from './circulation.service';

/** Paginated book issues (e.g. currently issued books). */
export function useIssues(params: BookIssueListParams) {
  return useQuery({
    queryKey: ['book-issues', params],
    queryFn: () => circulationService.listIssues(params),
  });
}

/** Issue a book to a student; refreshes issue lists on success. */
export function useIssueBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: circulationService.issue,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['book-issues'] }),
  });
}

/** Return an issued book; refreshes issue lists on success. */
export function useReturnBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: BookReturnRequest }) =>
      circulationService.returnBook(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['book-issues'] }),
  });
}

/** Paginated book reservations. */
export function useReservations(params: BookReservationListParams) {
  return useQuery({
    queryKey: ['book-reservations', params],
    queryFn: () => circulationService.listReservations(params),
  });
}

/** Create a book reservation; refreshes reservation lists on success. */
export function useCreateReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: circulationService.createReservation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['book-reservations'] }),
  });
}
