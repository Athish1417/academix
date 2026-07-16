import { createCrudService } from '@/modules/academics/crud';
import { postOne } from '@/services/api';
import type {
  Admission,
  CreateAdmissionRequest,
  UpdateAdmissionRequest,
  AdmissionDecisionRequest,
  AdmissionEnrollRequest,
} from '@/types/api';

const crud = createCrudService<
  Admission,
  CreateAdmissionRequest,
  UpdateAdmissionRequest
>('/admissions');

export const admissionsService = {
  ...crud,
  review: (id: string, body: AdmissionDecisionRequest): Promise<Admission> =>
    postOne<Admission, AdmissionDecisionRequest>(
      `/admissions/${id}/review`,
      body,
    ),
  approve: (id: string, body: AdmissionDecisionRequest): Promise<Admission> =>
    postOne<Admission, AdmissionDecisionRequest>(
      `/admissions/${id}/approve`,
      body,
    ),
  reject: (id: string, body: AdmissionDecisionRequest): Promise<Admission> =>
    postOne<Admission, AdmissionDecisionRequest>(
      `/admissions/${id}/reject`,
      body,
    ),
  cancel: (id: string, body: AdmissionDecisionRequest): Promise<Admission> =>
    postOne<Admission, AdmissionDecisionRequest>(
      `/admissions/${id}/cancel`,
      body,
    ),
  enroll: (id: string, body: AdmissionEnrollRequest): Promise<Admission> =>
    postOne<Admission, AdmissionEnrollRequest>(
      `/admissions/${id}/enroll`,
      body,
    ),
};
