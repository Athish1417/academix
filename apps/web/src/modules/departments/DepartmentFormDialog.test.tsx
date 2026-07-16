import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/utils';

const mocks = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}));

vi.mock('./hooks', () => ({
  useCreateDepartment: () => ({ mutate: mocks.createMutate, isPending: false }),
  useUpdateDepartment: () => ({ mutate: mocks.updateMutate, isPending: false }),
}));

vi.mock('@/modules/academics/lookups', () => ({
  useTeacherOptions: () => ({ data: [] }),
}));

import { DepartmentFormDialog } from './DepartmentFormDialog';

describe('DepartmentFormDialog', () => {
  beforeEach(() => {
    mocks.createMutate.mockReset();
    mocks.updateMutate.mockReset();
  });

  it('shows validation errors and does not submit when required fields are empty', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );

    await user.click(
      screen.getByRole('button', { name: /create department/i }),
    );

    expect(await screen.findByText(/name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/code is required/i)).toBeInTheDocument();
    expect(mocks.createMutate).not.toHaveBeenCalled();
  });

  it('submits the create mutation with valid values', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );

    await user.type(screen.getByLabelText(/name/i), 'Science');
    await user.type(screen.getByLabelText(/code/i), 'SCI');
    await user.click(
      screen.getByRole('button', { name: /create department/i }),
    );

    await waitFor(() => expect(mocks.createMutate).toHaveBeenCalledTimes(1));
    const [body] = mocks.createMutate.mock.calls[0];
    expect(body).toMatchObject({ name: 'Science', code: 'SCI' });
  });
});
