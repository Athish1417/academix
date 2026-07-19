/** Service for the Library dashboard summary. */
import { getOne } from '@/services/api';
import type { LibraryDashboard } from '@/types/api';

export const libraryDashboardService = {
  /** Fetch aggregate library statistics. */
  dashboard: () => getOne<LibraryDashboard>('/library/dashboard'),
};
