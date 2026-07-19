import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getOne, postOne } from '@/services/api';
import { createCrudHooks } from '@/modules/academics/crud';
import { studentFeesService } from './student-fees.service';
import type {
  StudentFeeAssignment,
  CreateStudentFeeAssignmentRequest,
  UpdateStudentFeeAssignmentRequest,
  StudentFeeAssignmentListParams,
  FeePayment,
  FeePaymentCreateRequest,
  Receipt,
} from '@/types/api';

export const {
  keys: studentFeeKeys,
  useList: useStudentFees,
  useOne: useStudentFee,
  useCreate: useCreateStudentFee,
} = createCrudHooks<
  StudentFeeAssignment,
  CreateStudentFeeAssignmentRequest,
  UpdateStudentFeeAssignmentRequest,
  StudentFeeAssignmentListParams
>('student-fee-assignments', studentFeesService);

/** Record a fee payment against an assignment. */
export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: FeePaymentCreateRequest) =>
      postOne<FeePayment, FeePaymentCreateRequest>('/fee-payments', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentFeeKeys.all });
      qc.invalidateQueries({ queryKey: ['fee-payments'] });
    },
  });
}

/** Fetch a printable receipt for a payment. */
export function useReceipt(id: string | undefined) {
  return useQuery({
    queryKey: ['fee-payments', 'receipt', id ?? ''],
    queryFn: () => getOne<Receipt>(`/fee-payments/${id}/receipt`),
    enabled: !!id,
  });
}
