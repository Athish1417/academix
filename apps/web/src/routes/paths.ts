/** Central route path constants. */
export const PATHS = {
  login: '/login',
  dashboard: '/',
  users: '/users',
  roles: '/roles',
  settings: '/settings',
  forbidden: '/403',
  notFound: '/404',
} as const;

export type AppPath = (typeof PATHS)[keyof typeof PATHS];
