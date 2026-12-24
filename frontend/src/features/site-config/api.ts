import type { PublicSiteConfig, SiteConfig, SiteConfigInput } from '@geocon/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';

const URL = '/admin/site-config';
const KEY = ['admin', 'site-config'];

export function usePublicSiteConfig() {
  return useQuery({
    queryKey: ['site-config'],
    queryFn: () => api<PublicSiteConfig>('/site-config'),
  });
}

export function useSiteConfig() {
  return useQuery({ queryKey: KEY, queryFn: () => api<SiteConfig>(URL) });
}

export function useSaveSiteConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SiteConfigInput) => api<SiteConfig>(URL, 'PUT', input),
    onSuccess: (config) => queryClient.setQueryData(KEY, config),
  });
}
