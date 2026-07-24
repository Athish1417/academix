import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/utils';

const mocks = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
}));

vi.mock('./hooks', () => ({
  useCreateUser: () => ({ mutate: mocks.createMutate, isPending: false }),
  useUpdateUser: () => ({ mutate: mocks.updateMutate, isPending: false }),
  useRoles: () => ({
    data: {
      items: [{ id: 'r1', name: 'teacher', label: 'Teacher' }],
      meta: { page: 1, page_size: 20, total: 1, total_pages: 1 },
    },
    isLoading: false,
  }),
}));

vi.mock('@/modules/academics/lookups', () => ({
  useDepartmentOptions: () => ({ data: [] }),
}));

import { UserFormDialog } from './UserFormDialog';

describe('UserFormDialog', () => {
  beforeEach(() => {
    mocks.createMutate.mockReset();
    mocks.updateMutate.mockReset();
  });

  it('blocks submit and shows validation errors when required fields are empty', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <UserFormDialog open onOpenChange={() => {}} user={null} />,
    );

    await user.click(screen.getByRole('button', { name: /create user/i }));

    expect(
      await screen.findByText(/first name is required/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/last name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/select at least one role/i)).toBeInTheDocument();
    expect(mocks.createMutate).not.toHaveBeenCalled();
  });

  it('submits the create payload with first/last name and role', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <UserFormDialog open onOpenChange={() => {}} user={null} />,
    );

    await user.type(screen.getByLabelText(/first name/i), 'Jane');
    await user.type(screen.getByLabelText(/last name/i), 'Doe');
    await user.type(screen.getByLabelText(/email/i), 'jane@school.edu');
    await user.type(
      screen.getByLabelText(/temporary password/i),
      'Password123',
    );
    await user.click(screen.getByRole('button', { name: /teacher/i }));
    await user.click(screen.getByRole('button', { name: /create user/i }));

    await waitFor(() => expect(mocks.createMutate).toHaveBeenCalledTimes(1));
    const [body] = mocks.createMutate.mock.calls[0];
    expect(body).toMatchObject({
      email: 'jane@school.edu',
      first_name: 'Jane',
      last_name: 'Doe',
      role_ids: ['r1'],
    });
  });
});
