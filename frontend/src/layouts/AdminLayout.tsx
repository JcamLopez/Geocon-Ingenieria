import { useMutation } from '@tanstack/react-query';
import { NavLink, Outlet } from 'react-router';
import { Logo } from '../components/Logo';
import { secondaryButton } from '../components/styles';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../features/dashboard/api';

const links = [
  { to: '/admin', label: 'Inicio' },
  { to: '/admin/categorias', label: 'Categorías' },
  { to: '/admin/proyectos', label: 'Proyectos' },
  { to: '/admin/servicios', label: 'Servicios' },
  { to: '/admin/mensajes', label: 'Mensajes' },
  { to: '/admin/configuracion', label: 'Configuración' },
  { to: '/admin/usuarios', label: 'Usuarios' },
];

export function AdminLayout() {
  const { logout } = useAuth();
  const { mutate, isPending, error } = useMutation({ mutationFn: logout });
  const unread = useDashboard().data?.newMessages ?? 0;

  return (
    <>
      <header className="border-b border-metal bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
          <Logo className="h-12 w-auto" />
          <nav aria-label="Panel" className="order-last flex w-full gap-1 overflow-x-auto">
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/admin'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 font-semibold ${isActive ? 'bg-navy text-white' : 'text-navy'}`
                }
              >
                {label}
                {to === '/admin/mensajes' && unread > 0 && (
                  <span className="ml-1 rounded-full bg-accent px-2 text-sm text-ink">
                    {unread}
                    <span className="sr-only"> sin leer</span>
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => mutate()}
            disabled={isPending}
            className={`ml-auto ${secondaryButton}`}
          >
            Cerrar sesión
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-4 p-4">
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error.message}
          </p>
        )}
        <Outlet />
      </main>
    </>
  );
}
