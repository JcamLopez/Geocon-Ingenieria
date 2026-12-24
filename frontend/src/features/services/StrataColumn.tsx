import { Link } from 'react-router';
import { usePublicServices } from './api';

const textures = ['stratum-fill', 'stratum-clay', 'stratum-sand', 'stratum-gravel'];

/** El catálogo dibujado como un perfil de sondeo: cada estrato es una categoría. */
export function StrataColumn() {
  const services = usePublicServices().data ?? [];
  const categories = new Map<string, { name: string; count: number }>();
  for (const { category } of services) {
    const count = (categories.get(category.slug)?.count ?? 0) + 1;
    categories.set(category.slug, { name: category.name, count });
  }
  if (categories.size === 0) return null;

  return (
    <nav aria-label="Áreas de servicio" className="border-t-4 border-accent">
      <ul>
        {[...categories].map(([slug, { name, count }], index) => (
          <li
            key={slug}
            className="animate-settle border-b-2 border-navy"
            // Se asientan de abajo hacia arriba, como se depositan los estratos.
            style={{ animationDelay: `${(categories.size - index) * 90}ms` }}
          >
            <Link
              to={`/servicios#${slug}`}
              className={`group flex min-h-16 items-center px-3 py-2 text-navy ${textures[index % textures.length]}`}
            >
              <span className="rounded bg-white px-3 py-1.5 leading-tight group-hover:bg-navy group-hover:text-white">
                <span className="block font-bold">{name}</span>
                <span className="block text-sm">
                  {count} {count === 1 ? 'servicio' : 'servicios'}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
