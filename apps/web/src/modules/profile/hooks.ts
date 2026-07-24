import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { profileService } from './profile.service';
import type { ProfileUpdateRequest } from '@/types/api';

export const profileKeys = {
  me: ['profile', 'me'] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: profileKeys.me,
    queryFn: () => profileService.get(),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ProfileUpdateRequest) => profileService.update(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.me }),
  });
}
