import { getOne, patchOne } from '@/services/api';
import type { ProfileUpdateRequest, User } from '@/types/api';

/** Self-service profile API. Always operates on the authenticated user. */
export const profileService = {
  get(): Promise<User> {
    return getOne<User>('/profile');
  },
  update(body: ProfileUpdateRequest): Promise<User> {
    return patchOne<User, ProfileUpdateRequest>('/profile', body);
  },
};
