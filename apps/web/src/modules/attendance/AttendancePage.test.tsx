import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/utils';

vi.mock('./hooks', () => ({
  useBulkMarkAttendance: () => ({ mutate: vi.fn(), isPending: false }),
  useAttendanceSummary: () => ({ data: undefined, isLoading: false }),
}));

vi.mock('@/modules/academics/lookups', () => ({
  useSectionOptions: () => ({ data: [] }),
  useSubjectOptions: () => ({ data: [] }),
  useTeacherOptions: () => ({ data: [] }),
  useStudentOptions: () => ({ data: [] }),
  useOperationsEnums: () => ({
    data: { attendance_statuses: ['present', 'absent', 'late', 'excused', 'half_day'] },
  }),
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ has: () => true }),
}));

import { AttendancePage } from './AttendancePage';

describe('AttendancePage', () => {
  it('renders the marking sheet header and prompts for a section', () => {
    renderWithProviders(<AttendancePage />);
    expect(
      screen.getByRole('heading', { name: /attendance/i }),
    ).toBeInTheDocument();
    // The marking-sheet description renders (page wired without crashing).
    expect(
      screen.getByText(/mark daily or subject-wise/i),
    ).toBeInTheDocument();
  });
});
