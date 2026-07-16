import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCrudHooks } from '@/modules/academics/crud';
import { admissionsService } from './admissions.service';
import type {
  Admission,
  CreateAdmissionRequest,
  UpdateAdmissionRequest,
  AdmissionListParams,
  AdmissionDecisionRequest,
  AdmissionEnrollRequest,
} from '@/types/api';

export const {
  keys: admissionKeys,
  useList: useAdmissions,
  useOne: useAdmission,
  useCreate: useCreateAdmission,
  useUpdate: useUpdateAdmission,
  useDelete: useDeleteAdmission,
} = createCrudHooks<
  Admission,
  CreateAdmissionRequest,
  UpdateAdmissionRequest,
  AdmissionListParams
>('admissions', admissionsService);

/** Shared invalidation for pipeline transitions: admissions + students. */
function useAdmissionTransition<B>(
  fn: (id: string, body: B) => Promise<Admission>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: B }) => fn(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: admissionKeys.all });
      qc.invalidateQueries({ queryKey: ['students'] });
    },
  });
}

export const useReviewAdmission = () =>
  useAdmissionTransition<AdmissionDecisionRequest>(admissionsService.review);

export const useApproveAdmission = () =>
  useAdmissionTransition<AdmissionDecisionRequest>(admissionsService.approve);

export const useRejectAdmission = () =>
  useAdmissionTransition<AdmissionDecisionRequest>(admissionsService.reject);

export const useCancelAdmission = () =>
  useAdmissionTransition<AdmissionDecisionRequest>(admissionsService.cancel);

export const useEnrollAdmission = () =>
  useAdmissionTransition<AdmissionEnrollRequest>(admissionsService.enroll);
