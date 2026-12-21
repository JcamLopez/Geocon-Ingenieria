import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';

export function DashboardPage() {
  usePageMeta('Panel | GEOCON', 'Panel de administración.');
  const { user, logout } = useAuth();
  const { mutate, isPending, error } = useMutation({ mutationFn: logout });

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">Escritorio</h1>
        <button
          type="button"
          onClick={() => mutate()}
          disabled={isPending}
          className="rounded-lg border border-navy px-4 py-2 font-semibold text-navy disabled:opacity-60"
        >
          Cerrar sesión
        </button>
      </header>
      <p>Hola, {user?.name}.</p>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error.message}
        </p>
      )}
    </main>
  );
}
