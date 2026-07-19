import { createCrudService } from '@/modules/academics/crud';
import type { FeePayment, FeePaymentCreateRequest } from '@/types/api';

export const paymentsService = createCrudService<
  FeePayment,
  FeePaymentCreateRequest,
  never
>('/fee-payments');
