import { useMemo } from 'react';
import { useAuth } from './useAuth';

export interface PermissionsApi {
  /** True if the user holds the given permission code (super admin → always). */
  has: (code: string) => boolean;
  /** True if the user holds every listed code. */
  hasAll: (codes: string[]) => boolean;
  /** True if the user holds at least one listed code. */
  hasAny: (codes: string[]) => boolean;
  isSuperAdmin: boolean;
  permissions: Set<string>;
}

export function usePermissions(): PermissionsApi {
  const { user } = useAuth();

  return useMemo(() => {
    const isSuperAdmin = user?.is_super_admin ?? false;
    const permissions = new Set(user?.permissions ?? []);
    const has = (code: string) => isSuperAdmin || permissions.has(code);
    return {
      has,
      hasAll: (codes) => codes.every(has),
      hasAny: (codes) => codes.some(has),
      isSuperAdmin,
      permissions,
    };
  }, [user]);
}
