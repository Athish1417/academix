/**
 * Axios instance + interceptors.
 *  - Request: attach `Authorization: Bearer <access>`.
 *  - Response 401: silently call /auth/refresh once, update tokens, retry the
 *    original request. If refresh fails → clear tokens and redirect to /login.
 */
import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { tokenStore } from './token-store';
import type { TokenBundle } from '@/types/api';
import { PATHS } from '@/routes/paths';

const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

/** A bare client (no interceptors) used to perform the refresh call itself. */
const refreshClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const REFRESH_PATH = '/auth/refresh';
const LOGIN_PATH = '/auth/login';

// Ensure only one refresh is in-flight; queued requests await the same promise.
let refreshPromise: Promise<string> | null = null;

function performRefresh(): Promise<string> {
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return Promise.reject(new Error('No refresh token'));

  return refreshClient
    .post<{ data: TokenBundle }>(REFRESH_PATH, { refresh_token: refreshToken })
    .then((res) => {
      const bundle = res.data.data;
      tokenStore.set({
        accessToken: bundle.access_token,
        refreshToken: bundle.refresh_token,
      });
      return bundle.access_token;
    });
}

function forceLogout(): void {
  tokenStore.clear();
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith(PATHS.login)) {
    const redirect = encodeURIComponent(
      window.location.pathname + window.location.search,
    );
    window.location.assign(`${PATHS.login}?from=${redirect}`);
  }
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.getAccess();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    const status = error.response?.status;

    // Not a retryable auth failure, or no config to retry.
    if (status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }

    // Never try to refresh the auth endpoints themselves.
    const url = original.url ?? '';
    if (url.includes(REFRESH_PATH) || url.includes(LOGIN_PATH)) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      refreshPromise = refreshPromise ?? performRefresh();
      const newAccess = await refreshPromise;
      refreshPromise = null;
      original.headers.set('Authorization', `Bearer ${newAccess}`);
      return api(original);
    } catch (refreshError) {
      refreshPromise = null;
      forceLogout();
      return Promise.reject(refreshError);
    }
  },
);

export type { AxiosRequestConfig };
