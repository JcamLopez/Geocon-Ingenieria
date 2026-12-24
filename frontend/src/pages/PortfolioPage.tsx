import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../components/PageHeader';
import { QueryStatus } from '../components/QueryStatus';
import { inputClass, secondaryButton } from '../components/styles';
import { usePublicCategories } from '../features/categories/api';
import { usePublicProjects } from '../features/projects/api';
import { ProjectCard } from '../features/projects/ProjectCard';
import { usePageMeta } from '../hooks/usePageMeta';

export function PortfolioPage() {
  usePageMeta(
    'Proyectos | GEOCON Ingeniería y Arquitectura',
    'Estudios de suelos, ensayos y diseños ejecutados por GEOCON en Caquetá y la región.',
  );
  // Los filtros viven en la URL para poder compartir el enlace.
  const [params, setParams] = useSearchParams();
  const category = params.get('categoria') ?? '';
  const search = params.get('q') ?? '';
  const page = Math.max(1, Number(params.get('pagina')) || 1);

  const change = (patch: Record<string, string>) => {
    const next = { categoria: category, q: search, pagina: '', ...patch };
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    change({ q: String(new FormData(event.currentTarget).get('q')).trim() });
  };

  const categories = usePublicCategories();
  const projects = usePublicProjects({ category, search, page });
  const meta = projects.data?.meta;
  const chips = [{ slug: '', name: 'Todos' }, ...(categories.data ?? [])];

  return (
    <>
      <PageHeader title="Proyectos">Obras y estudios en los que hemos trabajado.</PageHeader>
      <div className="wrap-page py-10">
        <form role="search" onSubmit={submit} className="flex max-w-md items-end gap-2">
          <label className="flex-1 font-semibold">
            Buscar por título
            <input
              key={search}
              type="search"
              name="q"
              defaultValue={search}
              maxLength={200}
              className={inputClass}
            />
          </label>
          <button type="submit" className={secondaryButton}>
            Buscar
          </button>
        </form>
        <div role="group" aria-label="Categoría" className="mt-5 flex flex-wrap gap-2">
          {chips.map(({ slug, name }) => (
            <button
              key={slug}
              type="button"
              aria-pressed={category === slug}
              onClick={() => change({ categoria: slug })}
              className="rounded border border-navy px-3 py-1.5 text-sm font-semibold text-navy aria-pressed:bg-navy aria-pressed:text-white"
            >
              {name}
            </button>
          ))}
        </div>

        {!projects.data ? (
          <QueryStatus error={projects.error} retry={() => void projects.refetch()} />
        ) : projects.data.data.length === 0 ? (
          <div className="py-10">
            <p>
              {category || search
                ? 'No hay proyectos con ese filtro.'
                : 'Pronto publicaremos nuestros proyectos.'}
            </p>
            {(category || search || page > 1) && (
              <button
                type="button"
                onClick={() => setParams({})}
                className="mt-2 font-semibold text-steel underline"
              >
                Ver todos los proyectos
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {projects.data.data.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <nav aria-label="Páginas" className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => change({ pagina: String(page - 1) })}
              className={secondaryButton}
            >
              Anterior
            </button>
            <span>
              Página {page} de {meta.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => change({ pagina: String(page + 1) })}
              className={secondaryButton}
            >
              Siguiente
            </button>
          </nav>
        )}
      </div>
    </>
  );
}
