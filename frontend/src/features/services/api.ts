import type { Service, ServiceFilter, ServiceUpdateInput } from '@geocon/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';

const URL = '/admin/services';

export function usePublicServices() {
  return useQuery({ queryKey: ['services'], queryFn: () => api<Service[]>('/services') });
}

export function useServices(filter: ServiceFilter) {
  const query = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1])),
  ).toString();
  return useQuery({
    queryKey: ['admin', 'services', query],
    queryFn: () => api<Service[]>(query ? `${URL}?${query}` : URL),
    placeholderData: keepPreviousData,
  });
}

function useAdminMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  // Las categorías muestran cuántos servicios tienen: se refresca todo el panel.
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export const useSaveService = () =>
  useAdminMutation(({ id, ...body }: ServiceUpdateInput & { id?: number }) =>
    id ? api(`${URL}/${id}`, 'PUT', body) : api(URL, 'POST', body),
  );

export const useReorderServices = () =>
  useAdminMutation((ids: number[]) => api(`${URL}/order`, 'PUT', { ids }));

export const useDeleteService = () =>
  useAdminMutation((id: number) => api(`${URL}/${id}`, 'DELETE'));
