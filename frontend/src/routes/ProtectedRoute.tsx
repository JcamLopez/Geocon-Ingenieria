import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const { pathname, search } = useLocation();

  if (isLoading) return <p className="p-6 text-center">Cargando…</p>;
  if (!user) {
    return <Navigate to={`/admin/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  }
  return <Outlet />;
}
