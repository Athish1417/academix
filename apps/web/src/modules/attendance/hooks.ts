/** React Query hooks for the attendance marking sheet. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { attendanceService } from './attendance.service';

/** Bulk-mark a section's attendance; invalidates cached attendance data. */
export function useBulkMarkAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: attendanceService.bulkMark,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance'] }),
  });
}

/** Fetch an attendance summary for the given params (present/absent/late…). */
export function useAttendanceSummary(
  params: Record<string, unknown>,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['attendance', 'summary', params],
    queryFn: () => attendanceService.summary(params),
    enabled,
  });
}
