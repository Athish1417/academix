import { createCrudHooks } from '@/modules/academics/crud';
import { paymentsService } from './payments.service';
import type {
  FeePayment,
  FeePaymentCreateRequest,
  FeePaymentListParams,
} from '@/types/api';

export const {
  keys: paymentKeys,
  useList: usePayments,
  useOne: usePayment,
} = createCrudHooks<
  FeePayment,
  FeePaymentCreateRequest,
  never,
  FeePaymentListParams
>('fee-payments', paymentsService);
