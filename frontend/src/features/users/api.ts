import type {
  ChangePasswordInput,
  UpdateProfileInput,
  User,
  UserCreateInput,
} from '@geocon/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ME_KEY } from '../../context/AuthContext';
import { api } from '../../services/api';

const URL = '/admin/users';

export function useUsers() {
  return useQuery({ queryKey: ['admin', 'users'], queryFn: () => api<User[]>(URL) });
}

function useUserMutation<T>(mutationFn: (input: T) => Promise<unknown>, refresh = true) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => refresh && queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export const useCreateUser = () =>
  useUserMutation((input: UserCreateInput) => api(URL, 'POST', input));

export const useSetUserStatus = () =>
  useUserMutation(({ id, isActive }: { id: number; isActive: boolean }) =>
    api(`${URL}/${id}`, 'PATCH', { isActive }),
  );

export const useResetPassword = () =>
  useUserMutation(
    ({ id, newPassword }: { id: number; newPassword: string }) =>
      api(`${URL}/${id}/password`, 'PUT', { newPassword }),
    false,
  );

export const useChangeOwnPassword = () =>
  useUserMutation((input: ChangePasswordInput) => api('/auth/password', 'PUT', input), false);

/** Actualiza el estado de sesión (barra superior) y la lista de usuarios. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => api<User>('/auth/me', 'PATCH', input),
    onSuccess: (user) => {
      queryClient.setQueryData(ME_KEY, user);
      return queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}
