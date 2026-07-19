/** React Query hooks for the Library dashboard. */
import { useQuery } from '@tanstack/react-query';
import { libraryDashboardService } from './library-dashboard.service';

/** Aggregate library statistics for the dashboard cards. */
export function useLibraryDashboard() {
  return useQuery({
    queryKey: ['library', 'dashboard'],
    queryFn: libraryDashboardService.dashboard,
  });
}
