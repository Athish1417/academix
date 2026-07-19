import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import { transportAssignmentsService } from './transport-assignments.service';
import type {
  TransportAssignmentListParams,
  TransportAssignCreateRequest,
} from '@/types/api';

const ROOT = 'transport-assignments';

export function useTransportAssignments(params: TransportAssignmentListParams) {
  return useQuery({
    queryKey: [ROOT, 'list', params],
    queryFn: () =>
      transportAssignmentsService.list(params as Record<string, unknown>),
    placeholderData: keepPreviousData,
  });
}

export function useAssignTransport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TransportAssignCreateRequest) =>
      transportAssignmentsService.assign(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: [ROOT] }),
  });
}

export function useCancelTransport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transportAssignmentsService.cancel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: [ROOT] }),
  });
}

export function useDeleteTransportAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transportAssignmentsService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: [ROOT] }),
  });
}
