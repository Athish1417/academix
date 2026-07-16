/**
 * Token storage. Access token is kept both in memory (fast, primary) and in
 * localStorage (so a hard reload stays authenticated). Refresh token lives in
 * localStorage. A tiny subscriber lets the AuthProvider react to clears.
 */
import type { AuthTokens } from '@/types/auth';

const ACCESS_KEY = 'academix.access';
const REFRESH_KEY = 'academix.refresh';

let accessToken: string | null = null;
const listeners = new Set<(tokens: AuthTokens | null) => void>();

function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage unavailable — memory-only session */
  }
}

// Hydrate access token from localStorage on module load.
accessToken = readLocal(ACCESS_KEY);

export const tokenStore = {
  getAccess(): string | null {
    return accessToken ?? readLocal(ACCESS_KEY);
  },
  getRefresh(): string | null {
    return readLocal(REFRESH_KEY);
  },
  set(tokens: AuthTokens): void {
    accessToken = tokens.accessToken;
    writeLocal(ACCESS_KEY, tokens.accessToken);
    writeLocal(REFRESH_KEY, tokens.refreshToken);
    emit(tokens);
  },
  clear(): void {
    accessToken = null;
    writeLocal(ACCESS_KEY, null);
    writeLocal(REFRESH_KEY, null);
    emit(null);
  },
  subscribe(fn: (tokens: AuthTokens | null) => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

function emit(tokens: AuthTokens | null): void {
  listeners.forEach((fn) => fn(tokens));
}
