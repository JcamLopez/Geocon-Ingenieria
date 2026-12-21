import type { LoginInput, User } from '@geocon/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, type ReactNode } from 'react';
import { api, ApiError } from '../services/api';

interface AuthValue {
  user: User | null;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);
export const ME_KEY = ['auth', 'me'];

async function fetchMe() {
  try {
    return await api<User>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, retry: false });

  const value: AuthValue = {
    user: data ?? null,
    isLoading,
    login: async (input) => {
      const user = await api<User>('/auth/login', 'POST', input);
      queryClient.setQueryData(ME_KEY, user);
    },
    logout: async () => {
      try {
        await api('/auth/logout', 'POST');
      } catch (error) {
        // 401: la sesión ya había expirado.
        if (!(error instanceof ApiError && error.status === 401)) throw error;
      }
      queryClient.setQueryData(ME_KEY, null);
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth requiere AuthProvider');
  return value;
}
