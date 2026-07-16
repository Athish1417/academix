import { api } from '@/services/axios';
import { getOne } from '@/services/api';
import type { ApiResponse, LoginRequest, TokenBundle, User } from '@/types/api';

export const authService = {
  async login(payload: LoginRequest): Promise<TokenBundle> {
    const res = await api.post<ApiResponse<TokenBundle>>('/auth/login', payload);
    return res.data.data;
  },

  async me(): Promise<User> {
    return getOne<User>('/auth/me');
  },

  async logout(refreshToken: string | null): Promise<void> {
    if (!refreshToken) return;
    try {
      await api.post('/auth/logout', { refresh_token: refreshToken });
    } catch {
      // Best-effort revoke — local clear happens regardless.
    }
  },
};
