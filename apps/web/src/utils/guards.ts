import type { ApiErrorBody } from '@/types/api';

/** Narrow an unknown value to our API error envelope. */
export function isApiError(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as { error: unknown }).error === 'object'
  );
}

/** Best-effort human message from any thrown/rejected value. */
export function getErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (isApiError(err)) return err.error.message || fallback;
  if (typeof err === 'object' && err !== null) {
    const maybe = err as {
      response?: { data?: unknown };
      message?: string;
    };
    if (maybe.response?.data && isApiError(maybe.response.data)) {
      return maybe.response.data.error.message || fallback;
    }
    if (typeof maybe.message === 'string') return maybe.message;
  }
  if (typeof err === 'string') return err;
  return fallback;
}
