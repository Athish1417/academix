/** Service for the Marks & Reports module: bulk mark entry + report cards. */
import { getOne, getPage, postOne } from '@/services/api';
import type {
  ExamSchedule,
  Mark,
  MarksBulkEntryRequest,
  ReportCard,
} from '@/types/api';

export const marksService = {
  /** Bulk-create/update marks for one exam schedule. */
  enterMarks: (body: MarksBulkEntryRequest) =>
    postOne<Mark[], MarksBulkEntryRequest>('/marks/bulk', body),

  /** Fetch a computed report card for a student in an exam. */
  reportCard: (examId: string, studentId: string) =>
    getOne<ReportCard>(`/marks/report/${examId}/${studentId}`),

  /** All exam schedules (for the entry roster picker). */
  listSchedules: () =>
    getPage<ExamSchedule>('/exam-schedules', {
      params: { page: 1, page_size: 100 },
    }).then((p) => p.items),
};
