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

import { DepartmentFormDialog, suggestCode } from './DepartmentFormDialog';

describe('suggestCode', () => {
  it('derives a code suggestion from a department name', () => {
    expect(suggestCode('Computer Science')).toBe('CS');
    expect(suggestCode('Artificial Intelligence')).toBe('AI');
    expect(suggestCode('Mathematics')).toBe('MATH');
    expect(suggestCode('School of the Arts')).toBe('SA');
    expect(suggestCode('')).toBe('');
  });
});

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

  it('auto-suggests the code from the name and submits it', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );

    await user.type(screen.getByLabelText(/name/i), 'Artificial Intelligence');
    // Code was auto-filled from the name.
    await waitFor(() =>
      expect(screen.getByLabelText(/code/i)).toHaveValue('AI'),
    );

    await user.click(
      screen.getByRole('button', { name: /create department/i }),
    );

    await waitFor(() => expect(mocks.createMutate).toHaveBeenCalledTimes(1));
    const [body] = mocks.createMutate.mock.calls[0];
    expect(body).toMatchObject({ name: 'Artificial Intelligence', code: 'AI' });
  });
});
