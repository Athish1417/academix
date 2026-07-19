/** Thin service for the attendance marking sheet (bulk mark + summary). */
import { getOne, postOne } from '@/services/api';
import type {
  AttendanceBulkMarkRequest,
  AttendanceRecord,
  AttendanceSummary,
} from '@/types/api';

export const attendanceService = {
  bulkMark: (body: AttendanceBulkMarkRequest) =>
    postOne<AttendanceRecord[], AttendanceBulkMarkRequest>(
      '/attendance/bulk',
      body,
    ),
  summary: (params: Record<string, unknown>) =>
    getOne<AttendanceSummary>('/attendance/summary', { params }),
};
