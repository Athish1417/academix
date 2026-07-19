import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/utils';

const mocks = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}));

vi.mock('./hooks', () => ({
  useCreateConcession: () => ({ mutate: mocks.createMutate, isPending: false }),
  useUpdateConcession: () => ({ mutate: mocks.updateMutate, isPending: false }),
}));

vi.mock('@/modules/academics/lookups', () => ({
  useFinanceEnums: () => ({ data: { concession_types: ['percentage', 'fixed'] } }),
}));

import { ConcessionFormDialog } from './ConcessionFormDialog';

describe('ConcessionFormDialog', () => {
  beforeEach(() => {
    mocks.createMutate.mockReset();
    mocks.updateMutate.mockReset();
  });

  it('blocks submit and shows errors when required fields are empty', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ConcessionFormDialog open onOpenChange={() => {}} concession={null} />,
    );
    await user.click(screen.getByRole('button', { name: /create concession/i }));
    expect(await screen.findByText(/name is required/i)).toBeInTheDocument();
    expect(mocks.createMutate).not.toHaveBeenCalled();
  });

  it('submits with a default percentage type when valid', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ConcessionFormDialog open onOpenChange={() => {}} concession={null} />,
    );
    await user.type(screen.getByLabelText(/name/i), 'Merit Scholarship');
    await user.type(screen.getByLabelText(/code/i), 'MERIT');
    await user.click(screen.getByRole('button', { name: /create concession/i }));
    await waitFor(() => expect(mocks.createMutate).toHaveBeenCalledTimes(1));
    const [body] = mocks.createMutate.mock.calls[0];
    expect(body).toMatchObject({
      name: 'Merit Scholarship',
      code: 'MERIT',
      concession_type: 'percentage',
    });
  });
});
