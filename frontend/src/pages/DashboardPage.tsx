import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';

export function DashboardPage() {
  usePageMeta('Panel | GEOCON', 'Panel de administración.');
  const { user } = useAuth();

  return (
    <>
      <h1 className="text-2xl font-bold text-navy">Escritorio</h1>
      <p>Hola, {user?.name}.</p>
    </>
  );
}
