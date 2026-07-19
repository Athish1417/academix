/** React Query hooks for the Inventory dashboard. */
import { useQuery } from '@tanstack/react-query';
import { inventoryDashboardService } from './inventory-dashboard.service';

/** Aggregate inventory statistics for the dashboard cards. */
export function useInventoryDashboard() {
  return useQuery({
    queryKey: ['inventory', 'dashboard'],
    queryFn: inventoryDashboardService.dashboard,
  });
}
