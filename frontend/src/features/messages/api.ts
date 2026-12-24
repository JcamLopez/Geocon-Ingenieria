import type { ContactMessage, MessageFilter, MessageStatus } from '@geocon/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiPage } from '../../services/api';

const URL = '/admin/messages';

export function useMessages(filter: Partial<MessageFilter>) {
  const query = new URLSearchParams(
    Object.entries(filter)
      .filter(([, value]) => value !== undefined && value !== '')
      .map(([key, value]) => [key, String(value)]),
  ).toString();
  return useQuery({
    queryKey: ['admin', 'messages', query],
    queryFn: () => apiPage<ContactMessage>(`${URL}?${query}`),
    placeholderData: keepPreviousData,
  });
}

/** Fuera de la clave `admin`: volver a pedir el detalle lo marcaría otra vez como leído. */
const detailKey = (id: number) => ['message', id];

export function useMessage(id: number) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: detailKey(id),
    queryFn: async () => {
      const message = await api<ContactMessage>(`${URL}/${id}`);
      // Abrirlo puede cambiar los conteos y el listado.
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      return message;
    },
    staleTime: Infinity,
    gcTime: 0,
  });
}

export function useSetMessageStatus(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: MessageStatus) => api<ContactMessage>(`${URL}/${id}`, 'PATCH', { status }),
    onSuccess: (message) => {
      queryClient.setQueryData(detailKey(id), message);
      return queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useDeleteMessage(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api(`${URL}/${id}`, 'DELETE'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}
