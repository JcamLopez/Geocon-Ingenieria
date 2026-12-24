import { Link } from 'react-router';
import { FieldError } from '../components/FieldError';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../features/dashboard/api';
import { usePageMeta } from '../hooks/usePageMeta';

export function DashboardPage() {
  usePageMeta('Panel | GEOCON', 'Panel de administración.');
  const { user } = useAuth();
  const { data, error } = useDashboard();

  const cards = [
    {
      to: '/admin/mensajes',
      label: 'Mensajes sin leer',
      count: data?.newMessages,
      highlight: Boolean(data?.newMessages),
    },
    {
      to: '/admin/proyectos',
      label: 'Proyectos publicados',
      count: data?.publishedProjects,
      detail: data && `Borradores: ${data.draftProjects}`,
    },
    { to: '/admin/servicios', label: 'Servicios activos', count: data?.activeServices },
    { to: '/admin/categorias', label: 'Categorías', count: data?.categories },
  ];
  const shortcuts = [
    ['/admin/proyectos/nuevo', 'Nuevo proyecto'],
    ['/admin/configuracion', 'Configuración del sitio'],
    ['/admin/usuarios', 'Usuarios'],
  ] as const;

  return (
    <>
      <h1 className="text-2xl font-bold text-navy">Escritorio</h1>
      <p>Hola, {user?.name}.</p>
      <FieldError message={error?.message} />

      <ul className="grid gap-3 sm:grid-cols-2">
        {cards.map(({ to, label, count, detail, highlight }) => (
          <li key={to}>
            <Link
              to={to}
              className={`block h-full rounded-xl border p-4 ${
                highlight ? 'border-accent bg-accent text-ink' : 'border-metal bg-white text-navy'
              }`}
            >
              <span className="block text-3xl font-bold">{count ?? '—'}</span>
              <span className="font-semibold">{label}</span>
              {detail && <span className="block text-sm">{detail}</span>}
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="font-bold text-navy">Accesos rápidos</h2>
      <ul className="flex flex-wrap gap-3">
        {shortcuts.map(([to, label]) => (
          <li key={to}>
            <Link to={to} className="text-navy underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
