import type { ContactMessageInput } from '@geocon/shared';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../services/api';

export function useSendMessage() {
  return useMutation({
    mutationFn: (input: ContactMessageInput) => api<{ id: number }>('/contact', 'POST', input),
  });
}
