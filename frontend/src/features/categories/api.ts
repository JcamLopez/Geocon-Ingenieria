import type { AdminCategory, Category, CategoryUpdateInput } from '@geocon/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';

const URL = '/admin/categories';

export function usePublicCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') });
}

export function useCategories() {
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => api<AdminCategory[]>(URL),
  });
}

function useAdminMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  // Los servicios muestran el nombre y el orden de su categoría: se refresca todo el panel.
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export const useSaveCategory = () =>
  useAdminMutation(({ id, ...body }: CategoryUpdateInput & { id?: number }) =>
    id ? api(`${URL}/${id}`, 'PUT', body) : api(URL, 'POST', body),
  );

export const useReorderCategories = () =>
  useAdminMutation((ids: number[]) => api(`${URL}/order`, 'PUT', { ids }));

export const useDeleteCategory = () =>
  useAdminMutation((id: number) => api(`${URL}/${id}`, 'DELETE'));
