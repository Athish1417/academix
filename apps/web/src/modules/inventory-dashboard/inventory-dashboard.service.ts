/** Service for the Inventory dashboard summary. */
import { getOne } from '@/services/api';
import type { InventoryDashboard } from '@/types/api';

export const inventoryDashboardService = {
  /** Fetch aggregate inventory & asset statistics. */
  dashboard: () => getOne<InventoryDashboard>('/inventory/dashboard'),
};
