import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';
import type { Department } from '@/types/api';

const sample: Department = {
  id: 'd1',
  name: 'Science',
  code: 'SCI',
  description: null,
  head_teacher_id: null,
  head_teacher: { id: 't1', employee_code: 'EMP1', full_name: 'Ada Lovelace' },
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

vi.mock('./hooks', () => ({
  useDepartments: () => ({
    data: {
      items: [sample],
      meta: { page: 1, page_size: 10, total: 1, total_pages: 1 },
    },
    isLoading: false,
    isFetching: false,
  }),
  useDepartment: () => ({ data: undefined }),
  useDeleteDepartment: () => ({ mutate: vi.fn(), isPending: false }),
  useForceDeleteDepartment: () => ({ mutate: vi.fn(), isPending: false }),
  useSetDepartmentActive: () => ({ mutate: vi.fn(), isPending: false }),
  useRestoreDepartment: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateDepartment: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateDepartment: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@/modules/academics/lookups', () => ({
  useTeacherOptions: () => ({ data: [] }),
}));

const permissionMock = vi.hoisted(() => ({ has: vi.fn(() => true) }));
vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => permissionMock,
}));

import { DepartmentsListPage } from './DepartmentsListPage';

describe('DepartmentsListPage', () => {
  it('renders department rows and the create action when permitted', () => {
    renderWithProviders(<DepartmentsListPage />);

    expect(screen.getByText('Science')).toBeInTheDocument();
    expect(screen.getByText('SCI')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /new department/i }),
    ).toBeInTheDocument();
  });

  it('hides the create action without permission', () => {
    permissionMock.has.mockReturnValue(false);
    renderWithProviders(<DepartmentsListPage />);
    expect(
      screen.queryByRole('button', { name: /new department/i }),
    ).not.toBeInTheDocument();
  });
});
