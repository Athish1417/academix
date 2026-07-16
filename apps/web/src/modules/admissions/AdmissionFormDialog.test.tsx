import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/utils';

const mocks = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}));

vi.mock('./hooks', () => ({
  useCreateAdmission: () => ({ mutate: mocks.createMutate, isPending: false }),
  useUpdateAdmission: () => ({ mutate: mocks.updateMutate, isPending: false }),
}));

vi.mock('@/modules/academics/lookups', () => ({
  useAcademicsEnums: () => ({ data: { genders: ['male', 'female', 'other'] } }),
  useProgramOptions: () => ({ data: [] }),
}));

import { AdmissionFormDialog } from './AdmissionFormDialog';

describe('AdmissionFormDialog', () => {
  beforeEach(() => {
    mocks.createMutate.mockReset();
    mocks.updateMutate.mockReset();
  });

  it('blocks submit and surfaces errors when required fields are empty', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AdmissionFormDialog open onOpenChange={() => {}} admission={null} />,
    );

    await user.click(
      screen.getByRole('button', { name: /create application/i }),
    );

    expect(
      await screen.findByText(/application number is required/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/first name is required/i)).toBeInTheDocument();
    expect(mocks.createMutate).not.toHaveBeenCalled();
  });

  it('submits the applicant payload when valid', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AdmissionFormDialog open onOpenChange={() => {}} admission={null} />,
    );

    await user.type(screen.getByLabelText(/application number/i), 'APP-1');
    await user.type(screen.getByLabelText(/first name/i), 'Jane');
    await user.type(screen.getByLabelText(/last name/i), 'Doe');
    await user.click(
      screen.getByRole('button', { name: /create application/i }),
    );

    await waitFor(() => expect(mocks.createMutate).toHaveBeenCalledTimes(1));
    const [body] = mocks.createMutate.mock.calls[0];
    expect(body).toMatchObject({
      application_number: 'APP-1',
      first_name: 'Jane',
      last_name: 'Doe',
    });
  });
});
