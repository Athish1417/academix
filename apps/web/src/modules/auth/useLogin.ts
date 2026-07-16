import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import type { User } from '@/types/api';

export interface LoginValues {
  email: string;
  password: string;
}

/** Mutation wrapper around the auth context login for the login form. */
export function useLogin() {
  const { login } = useAuth();
  return useMutation<User, unknown, LoginValues>({
    mutationFn: ({ email, password }) => login(email, password),
  });
}
