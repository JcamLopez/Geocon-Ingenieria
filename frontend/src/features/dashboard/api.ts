import type { DashboardSummary } from '@geocon/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';

export function useDashboard() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => api<DashboardSummary>('/admin/dashboard'),
    // Los mensajes llegan sin que el panel haga nada.
    refetchInterval: 60_000,
  });
}
