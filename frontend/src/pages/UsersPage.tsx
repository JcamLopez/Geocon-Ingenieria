import { usePageMeta } from '../hooks/usePageMeta';

export function UsersPage() {
  usePageMeta('Usuarios | GEOCON', 'Panel de administración.');
  return (
    <>
      <h1 className="text-2xl font-bold text-navy">Usuarios</h1>
      <p>Esta pantalla se construirá en una próxima fase.</p>
    </>
  );
}
