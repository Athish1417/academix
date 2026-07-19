import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/utils';

const mocks = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}));

vi.mock('./hooks', () => ({
  useCreateAcademicYear: () => ({ mutate: mocks.createMutate, isPending: false }),
  useUpdateAcademicYear: () => ({ mutate: mocks.updateMutate, isPending: false }),
}));

import { AcademicYearFormDialog } from './AcademicYearFormDialog';

describe('AcademicYearFormDialog', () => {
  beforeEach(() => {
    mocks.createMutate.mockReset();
    mocks.updateMutate.mockReset();
  });

  it('surfaces validation errors and blocks submit when empty', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AcademicYearFormDialog open onOpenChange={() => {}} academicYear={null} />,
    );
    await user.click(
      screen.getByRole('button', { name: /create academic year/i }),
    );
    expect(await screen.findByText(/name is required/i)).toBeInTheDocument();
    expect(mocks.createMutate).not.toHaveBeenCalled();
  });

  it('submits with valid values', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AcademicYearFormDialog open onOpenChange={() => {}} academicYear={null} />,
    );
    await user.type(screen.getByLabelText(/name/i), '2026-2027');
    await user.type(screen.getByLabelText(/start date/i), '2026-06-01');
    await user.type(screen.getByLabelText(/end date/i), '2027-04-30');
    await user.click(
      screen.getByRole('button', { name: /create academic year/i }),
    );
    await waitFor(() => expect(mocks.createMutate).toHaveBeenCalledTimes(1));
    const [body] = mocks.createMutate.mock.calls[0];
    expect(body).toMatchObject({
      name: '2026-2027',
      start_date: '2026-06-01',
      end_date: '2027-04-30',
    });
  });
});
