/** React Query hooks for the Marks & Reports module. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { marksService } from './marks.service';

/** Bulk mark entry; invalidates cached marks on success. */
export function useEnterMarks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: marksService.enterMarks,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['marks'] }),
  });
}

/** All exam schedules for the entry roster picker. */
export function useExamSchedulesList() {
  return useQuery({
    queryKey: ['lookup', 'exam-schedules-all'],
    queryFn: marksService.listSchedules,
  });
}

/** Computed report card, fetched only when both ids are present. */
export function useReportCard(
  examId: string,
  studentId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['marks', 'report', examId, studentId],
    queryFn: () => marksService.reportCard(examId, studentId),
    enabled: enabled && !!examId && !!studentId,
  });
}
