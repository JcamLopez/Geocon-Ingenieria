import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Logo } from '../components/Logo';
import { usePublicSiteConfig } from '../features/site-config/api';
import { ContactList } from '../features/site-config/ContactList';
import { SocialLinks } from '../features/site-config/SocialLinks';
import { whatsappUrl } from '../utils/whatsappUrl';

const links = [
  { to: '/', label: 'Inicio' },
  { to: '/proyectos', label: 'Proyectos' },
  { to: '/servicios', label: 'Servicios' },
  { to: '/contacto', label: 'Contacto' },
];

export function PublicLayout() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const config = usePublicSiteConfig().data;
  const name = config?.companyName ?? 'GEOCON Ingeniería y Arquitectura';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:absolute">
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-30 border-b border-metal/40 bg-white">
        <div className="wrap-page flex flex-wrap items-center justify-between gap-x-6 py-2">
          <Link to="/" onClick={() => setOpen(false)}>
            <Logo className="h-12 w-auto md:h-14" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="menu"
            className="rounded-md p-2 text-navy md:hidden"
          >
            <span className="sr-only">Menú</span>
            <svg viewBox="0 0 24 24" className="size-7" stroke="currentColor" strokeWidth="2">
              <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M3 6h18M3 12h18M3 18h18'} />
            </svg>
          </button>
          <nav
            id="menu"
            aria-label="Principal"
            className={`${open ? 'flex' : 'hidden'} w-full flex-col py-2 md:flex md:w-auto md:flex-row md:gap-7 md:py-0`}
          >
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `border-b-2 py-2 font-semibold text-navy ${isActive ? 'border-accent' : 'border-transparent hover:border-metal'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="contenido" className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-ink pt-12 pb-24 text-white md:pb-10">
        <div className="wrap-page grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <div className="inline-block rounded-md bg-white p-3">
              <Logo className="h-14 w-auto" />
            </div>
            <p className="font-semibold">{name}</p>
            {config && <SocialLinks config={config} />}
          </div>
          {config && <ContactList config={config} />}
          <nav aria-label="Pie de página">
            <ul className="space-y-2">
              {links.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="wrap-page mt-10 flex flex-wrap justify-between gap-2 text-sm text-white/60">
          <p>
            © {new Date().getFullYear()} {name}
          </p>
          <Link to="/admin" className="hover:underline">
            Administración
          </Link>
        </div>
      </footer>

      {config?.whatsappNumber && (
        <a
          href={whatsappUrl(config.whatsappNumber, config.whatsappMessage)}
          target="_blank"
          rel="noreferrer"
          aria-label="Escribir por WhatsApp"
          className="fixed right-4 bottom-4 z-20 grid size-14 place-items-center rounded-full bg-[#25d366] text-ink shadow-lg hover:brightness-105"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M3.5 20.5l1.3-4.4a8.5 8.5 0 113.3 3.2z" />
            <path
              fill="currentColor"
              stroke="none"
              d="M8.6 7.6c.3-.3.9-.4 1.1 0l1 2.2-.8 1c.8 1.6 1.9 2.7 3.5 3.4l.8-1c.2-.2.4-.2.7-.1l2 1c.2.9-.5 2-1.7 2.2-1.300.2-3.4-.4-5.300-2.300-1.800-1.800-2.600-3.700-2.300-4.900.2-.700.6-1.200 1-1.500z"
            />
          </svg>
        </a>
      )}
    </div>
  );
}
