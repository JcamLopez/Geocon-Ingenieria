import type {
  ExternalMediaInput,
  MediaUpdateInput,
  Project,
  ProjectFilter,
  ProjectFlagsInput,
  ProjectListItem,
  ProjectMedia,
  ProjectUpdateInput,
} from '@geocon/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, apiPage } from '../../services/api';

const URL = '/admin/projects';

function toQuery(filter: Partial<ProjectFilter>) {
  return new URLSearchParams(
    Object.entries(filter)
      .filter(([, value]) => value !== undefined && value !== '')
      .map(([key, value]) => [key, String(value)]),
  ).toString();
}

export function usePublicProjects(filter: Partial<ProjectFilter>) {
  const query = toQuery(filter);
  return useQuery({
    queryKey: ['projects', query],
    queryFn: () => apiPage<ProjectListItem>(`/projects?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function usePublicProject(slug: string) {
  return useQuery({
    queryKey: ['project', slug],
    queryFn: () => api<Project>(`/projects/${encodeURIComponent(slug)}`),
    // Un 404 es definitivo: se muestra de inmediato.
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });
}

export function useProjects(filter: Partial<ProjectFilter>) {
  const query = toQuery(filter);
  return useQuery({
    queryKey: ['admin', 'projects', query],
    queryFn: () => apiPage<ProjectListItem>(`${URL}?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function useProject(id: number) {
  return useQuery({
    queryKey: ['admin', 'project', id],
    queryFn: () => api<Project>(`${URL}/${id}`),
  });
}

function useAdminMutation<T, R = unknown>(mutationFn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  // Listado y detalle muestran portada y estado: se refresca todo el panel.
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export const useSaveProject = () =>
  useAdminMutation(({ id, ...body }: ProjectUpdateInput & { id?: number }) =>
    id ? api<Project>(`${URL}/${id}`, 'PUT', body) : api<Project>(URL, 'POST', body),
  );

export const usePatchProject = () =>
  useAdminMutation(({ id, ...flags }: ProjectFlagsInput & { id: number }) =>
    api(`${URL}/${id}`, 'PATCH', flags),
  );

export const useDeleteProject = () =>
  useAdminMutation((id: number) => api(`${URL}/${id}`, 'DELETE'));

export const useUploadMedia = (projectId: number) =>
  useAdminMutation((files: File[]) => {
    const body = new FormData();
    for (const file of files) body.append('files', file);
    return api<ProjectMedia[]>(`${URL}/${projectId}/media`, 'POST', body);
  });

export const useAddExternalMedia = (projectId: number) =>
  useAdminMutation((input: ExternalMediaInput) =>
    api<ProjectMedia>(`${URL}/${projectId}/media/external`, 'POST', input),
  );

export const useUpdateMedia = (projectId: number) =>
  useAdminMutation(({ mediaId, ...body }: MediaUpdateInput & { mediaId: number }) =>
    api<ProjectMedia>(`${URL}/${projectId}/media/${mediaId}`, 'PATCH', body),
  );

export const useReorderMedia = (projectId: number) =>
  useAdminMutation((ids: number[]) => api(`${URL}/${projectId}/media/order`, 'PUT', { ids }));

export const useDeleteMedia = (projectId: number) =>
  useAdminMutation((mediaId: number) => api(`${URL}/${projectId}/media/${mediaId}`, 'DELETE'));
