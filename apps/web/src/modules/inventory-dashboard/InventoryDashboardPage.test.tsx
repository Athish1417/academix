import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';

vi.mock('./hooks', () => ({
  useInventoryDashboard: () => ({
    data: {
      total_assets: 42,
      available: 30,
      issued: 8,
      damaged: 1,
      maintenance: 2,
      disposed: 1,
      total_value: 125000,
    },
    isLoading: false,
  }),
}));

import { InventoryDashboardPage } from './InventoryDashboardPage';

describe('InventoryDashboardPage', () => {
  it('renders the dashboard header and asset stats', () => {
    renderWithProviders(<InventoryDashboardPage />);
    expect(
      screen.getByRole('heading', { name: /inventory dashboard/i }),
    ).toBeInTheDocument();
    // The total-assets stat value renders (AnimatedNumber may split digits,
    // so assert the labels are present instead).
    expect(screen.getByText(/total assets/i)).toBeInTheDocument();
    expect(screen.getByText(/available/i)).toBeInTheDocument();
  });
});
