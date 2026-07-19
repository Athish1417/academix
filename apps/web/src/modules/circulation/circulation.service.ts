/** Service for the Library circulation module: issue/return + reservations. */
import { getPage, postOne } from '@/services/api';
import type {
  BookIssue,
  BookIssueCreateRequest,
  BookIssueListParams,
  BookReturnRequest,
  BookReservation,
  BookReservationListParams,
  CreateBookReservationRequest,
} from '@/types/api';

export const circulationService = {
  /** Issue an available copy of a book to a student. */
  issue: (body: BookIssueCreateRequest) =>
    postOne<BookIssue, BookIssueCreateRequest>('/book-issues/issue', body),

  /** Return an issued book; response carries the computed fine. */
  returnBook: (id: string, body: BookReturnRequest) =>
    postOne<BookIssue, BookReturnRequest>(`/book-issues/${id}/return`, body),

  /** Paginated list of book issues. */
  listIssues: (params: BookIssueListParams) =>
    getPage<BookIssue>('/book-issues', { params }),

  /** Paginated list of book reservations. */
  listReservations: (params: BookReservationListParams) =>
    getPage<BookReservation>('/book-reservations', { params }),

  /** Create a reservation for a book. */
  createReservation: (body: CreateBookReservationRequest) =>
    postOne<BookReservation, CreateBookReservationRequest>(
      '/book-reservations',
      body,
    ),
};
